import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { paymentApi } from '@/api/payment.api';
import { toast } from 'sonner';

declare global {
  interface Window {
    snap: {
      pay: (
        token: string,
        options: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export function useSnapPay() {
  const [isPending, setIsPending] = useState(false);
  const [lastQrisInfo, setLastQrisInfo] = useState<{ orderId: string; qrisUrl: string | null; qrisExpiry: string | null } | null>(null);
  const navigate = useNavigate();

  const pay = async (
    orderId: string,
    callbacks: {
      onSuccess?: () => void;
      onPending?: () => void;
      onClose?: () => void;
      redirectTo?: string;
    } = {}
  ) => {
    setIsPending(true);
    try {
      const res = await paymentApi.getSnapToken(orderId);
      const { snapToken, qrisUrl, qrisExpiry } = res.data!;

      setLastQrisInfo({ orderId, qrisUrl, qrisExpiry });

      if (!window.snap) {
        toast.error('Midtrans Snap belum dimuat, coba refresh halaman');
        return;
      }

      const redirect = callbacks.redirectTo ?? '/orders';

      window.snap.pay(snapToken, {
        onSuccess: () => {
          toast.success('Pembayaran berhasil!');
          callbacks.onSuccess?.();
          void navigate({ to: redirect });
        },
        onPending: () => {
          toast.info('Pembayaran sedang diproses, kami akan konfirmasi segera');
          callbacks.onPending?.();
          void navigate({ to: redirect });
        },
        onError: () => {
          toast.error('Pembayaran gagal, silakan coba lagi');
        },
        onClose: () => {
          callbacks.onClose?.();
        },
      });
    } catch {
      toast.error('Gagal memuat halaman pembayaran');
    } finally {
      setIsPending(false);
    }
  };

  return { pay, isPending, lastQrisInfo };
}

export function useCheckPaymentStatus(onConfirmed: () => void) {
  return useMutation({
    mutationFn: (orderId: string) => paymentApi.checkStatus(orderId),
    onSuccess: (res) => {
      if (res.data?.paymentStatus === 'DIKONFIRMASI') {
        toast.success('Pembayaran dikonfirmasi!');
        onConfirmed();
      } else {
        toast.info('Pembayaran belum terkonfirmasi, coba beberapa saat lagi');
      }
    },
    onError: () => toast.error('Gagal mengecek status pembayaran'),
  });
}

export function useSyncPaymentStatus(onSynced: () => void) {
  return useMutation({
    mutationFn: (orderId: string) => paymentApi.syncStatus(orderId),
    onSuccess: (res) => {
      if (res.data?.paymentStatus === 'DIKONFIRMASI') {
        toast.success('Pembayaran terkonfirmasi dari Midtrans');
        onSynced();
      } else {
        toast.info(`Status Midtrans: ${res.data?.midtransStatus ?? 'belum settlement'}`);
      }
    },
    onError: () => toast.error('Gagal sinkronisasi status pembayaran'),
  });
}

export function useQrisInfo() {
  return useMutation({
    mutationFn: (orderId: string) => paymentApi.getQrisInfo(orderId),
    onError: () => toast.error('Gagal mengambil QRIS URL'),
  });
}
