import { snap } from '@/config/midtrans';
import { paymentRepository } from '@/repositories/payment.repository';
import { orderRepository } from '@/repositories/order.repository';
import { AppError } from '@/utils/AppError';
import { broadcast, broadcastAll } from '@/websocket/index';

type SnapTransactionDetail = {
  result?: {
    qris_url?: string;
    qris_expiration_raw?: string;
    transaction_status?: string;
  };
};

// Fetch QRIS info from Snap transaction detail endpoint using the snap token
async function fetchSnapQrisUrl(snapToken: string) {
  const isProduction = process.env.MIDTRANS_IS_PRODUCTION === 'true';
  const baseUrl = isProduction ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com';
  const auth = Buffer.from(`${process.env.MIDTRANS_SERVER_KEY ?? ''}:`).toString('base64');

  const res = await fetch(`${baseUrl}/snap/v1/transactions/${snapToken}`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const data = (await res.json()) as SnapTransactionDetail;

  return {
    qrisUrl: data.result?.qris_url ?? null,
    expiryTime: data.result?.qris_expiration_raw ?? null,
    transactionStatus: data.result?.transaction_status ?? null,
  };
}

// Shared: pull latest status from Midtrans and update DB if changed
async function syncFromMidtrans(orderId: string) {
  const order = await orderRepository.findById(orderId);
  if (!order || !order.payment) return null;

  const snapAny = snap as unknown as {
    transaction: { status: (id: string) => Promise<Record<string, string>> };
  };
  const res = await snapAny.transaction.status(orderId);
  const { transaction_status, fraud_status, transaction_id } = res;

  let paymentStatus: 'DIKONFIRMASI' | 'DITOLAK' | null = null;
  if (
    (transaction_status === 'capture' && fraud_status === 'accept') ||
    transaction_status === 'settlement'
  ) {
    paymentStatus = 'DIKONFIRMASI';
  } else if (['cancel', 'deny', 'expire'].includes(transaction_status)) {
    paymentStatus = 'DITOLAK';
  }

  if (paymentStatus && order.payment.status !== paymentStatus) {
    await paymentRepository.updateStatus(orderId, paymentStatus, transaction_id);
    if (paymentStatus === 'DIKONFIRMASI') {
      // Auto-accept the order so kasir doesn't have to manually click "Terima"
      if (order.status === 'MENUNGGU') {
        await orderRepository.updateStatus(orderId, 'DITERIMA');
        broadcastAll('ORDER_STATUS_UPDATED', { orderId, status: 'DITERIMA' });
        if (order.userId) broadcast(`customer-${order.userId}`, 'ORDER_STATUS_UPDATED', { orderId, status: 'DITERIMA' });
      }
      broadcastAll('PAYMENT_CONFIRMED', { orderId });
      if (order.userId) broadcast(`customer-${order.userId}`, 'PAYMENT_CONFIRMED', { orderId });
    }
  }

  return { paymentStatus: paymentStatus ?? order.payment.status, midtransStatus: transaction_status };
}

export const paymentService = {
  createSnapToken: async (orderId: string, userId: string) => {
    const order = await orderRepository.findById(orderId);
    if (!order) throw new AppError('Pesanan tidak ditemukan', 404);
    if (order.userId !== userId) throw new AppError('Tidak diizinkan', 403);

    // Return existing token only if payment is still pending (not expired/rejected)
    let snapToken: string;
    if (order.payment?.snapToken && order.payment.status === 'MENUNGGU') {
      snapToken = order.payment.snapToken;
    } else {
      const { token } = await snap.createTransaction({
        transaction_details: {
          order_id: orderId,
          gross_amount: Math.max(0, Number(order.totalAmount) - Number(order.discountAmount ?? 0)),
        },
        payment_type: 'qris',
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);
      snapToken = token;
      await paymentRepository.upsert(orderId, {
        amount: Math.max(0, Number(order.totalAmount) - Number(order.discountAmount ?? 0)),
        snapToken,
      });
    }

    const qrisInfo = await fetchSnapQrisUrl(snapToken);
    return {
      snapToken,
      clientKey: process.env.MIDTRANS_CLIENT_KEY,
      qrisUrl: qrisInfo.qrisUrl,
      qrisExpiry: qrisInfo.expiryTime,
    };
  },

  // Customer: cek status bayar milik sendiri
  checkStatus: async (orderId: string, userId: string) => {
    const order = await orderRepository.findById(orderId);
    if (!order) throw new AppError('Pesanan tidak ditemukan', 404);
    if (order.userId !== userId) throw new AppError('Tidak diizinkan', 403);
    if (!order.payment) return { paymentStatus: 'BELUM_BAYAR' };
    return syncFromMidtrans(orderId);
  },

  // Kasir/Owner: force-sync status bayar dari Midtrans untuk order apapun
  syncStatus: async (orderId: string) => {
    const order = await orderRepository.findById(orderId);
    if (!order) throw new AppError('Pesanan tidak ditemukan', 404);
    if (!order.payment) return { paymentStatus: 'BELUM_BAYAR' };
    return syncFromMidtrans(orderId);
  },

  // Ambil QRIS URL dari Snap transaction detail (untuk testing di payment simulator)
  getQrisInfo: async (orderId: string, userId: string, role: string) => {
    const order = await orderRepository.findById(orderId);
    if (!order) throw new AppError('Pesanan tidak ditemukan', 404);
    if (role === 'CUSTOMER' && order.userId !== userId) throw new AppError('Tidak diizinkan', 403);
    if (!order.payment?.snapToken) throw new AppError('Belum ada payment untuk pesanan ini', 404);
    return fetchSnapQrisUrl(order.payment.snapToken);
  },

  handleWebhook: async (notification: Record<string, string>) => {
    // snap.transaction exists at runtime but is missing from @types/midtrans-client
    const snapAny = snap as unknown as { transaction: { notification: (n: unknown) => Promise<Record<string, string>> } };
    const statusResponse = await snapAny.transaction.notification(notification);
    const { order_id, transaction_status, fraud_status, transaction_id } = statusResponse;

    let paymentStatus: 'DIKONFIRMASI' | 'DITOLAK' | null = null;

    if (
      (transaction_status === 'capture' && fraud_status === 'accept') ||
      transaction_status === 'settlement'
    ) {
      paymentStatus = 'DIKONFIRMASI';
    } else if (['cancel', 'deny', 'expire'].includes(transaction_status)) {
      paymentStatus = 'DITOLAK';
    }

    if (!paymentStatus) return;

    await paymentRepository.updateStatus(order_id, paymentStatus, transaction_id);

    if (paymentStatus === 'DIKONFIRMASI') {
      const order = await orderRepository.findById(order_id);
      if (order?.status === 'MENUNGGU') {
        await orderRepository.updateStatus(order_id, 'DITERIMA');
        broadcastAll('ORDER_STATUS_UPDATED', { orderId: order_id, status: 'DITERIMA' });
        if (order.userId) broadcast(`customer-${order.userId}`, 'ORDER_STATUS_UPDATED', { orderId: order_id, status: 'DITERIMA' });
      }
      broadcastAll('PAYMENT_CONFIRMED', { orderId: order_id });
      if (order?.userId) {
        broadcast(`customer-${order.userId}`, 'PAYMENT_CONFIRMED', { orderId: order_id });
      }
    }
  },
};
