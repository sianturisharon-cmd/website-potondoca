import prisma from '@/config/prisma';

type PaymentStatus = 'MENUNGGU' | 'DIKONFIRMASI' | 'DITOLAK';

export const paymentRepository = {
  findByOrderId: (orderId: string) =>
    prisma.payment.findUnique({ where: { orderId } }),

  upsert: (
    orderId: string,
    data: { amount: number; snapToken: string }
  ) =>
    prisma.payment.upsert({
      where: { orderId },
      create: { orderId, method: 'MIDTRANS', status: 'MENUNGGU', ...data },
      update: { snapToken: data.snapToken },
    }),

  updateStatus: (orderId: string, status: PaymentStatus, transactionId?: string) =>
    prisma.payment.update({
      where: { orderId },
      data: {
        status,
        transactionId,
        confirmedAt: status === 'DIKONFIRMASI' ? new Date() : undefined,
      },
    }),
};
