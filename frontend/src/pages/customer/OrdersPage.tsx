import { useCallback, useEffect, useState } from 'react';
import { useMyOrders, orderKeys } from '@/hooks/useOrder';
import { useAuthStore } from '@/stores/auth.store';
import { wsClient } from '@/lib/websocket';
import { useSnapPay, useCheckPaymentStatus, useQrisInfo } from '@/hooks/usePayment';
import { OrderStatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ClipboardList, CreditCard, CheckCircle2, Clock, RefreshCw, AlertTriangle, QrCode, Copy, Check } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';

// Status step indicator
const STATUS_STEPS = ['MENUNGGU', 'DITERIMA', 'SIAP', 'SELESAI'] as const;
const STATUS_STEP_LABEL: Record<string, string> = {
  MENUNGGU: 'Menunggu',
  DITERIMA: 'Diproses',
  SIAP: 'Siap',
  SELESAI: 'Selesai',
};

function OrderProgressBar({ status }: { status: string }) {
  if (status === 'DIBATALKAN') {
    return (
      <div className="flex items-center gap-1.5 text-xs text-red-600 bg-red-50 rounded-lg p-2">
        <span className="h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
        Pesanan dibatalkan
      </div>
    );
  }

  // DIPROSES treated same as DITERIMA (removed from flow but may exist in old data)
  const normalized = status === 'DIPROSES' ? 'DITERIMA' : status;
  const currentIdx = STATUS_STEPS.indexOf(normalized as typeof STATUS_STEPS[number]);

  return (
    <div className="space-y-1.5">
      <div className="flex">
        {STATUS_STEPS.map((step, idx) => (
          <div key={step} className="flex-1 flex items-center">
            <div
              className={`h-1.5 flex-1 rounded-full transition-colors ${
                idx <= currentIdx ? 'bg-primary' : 'bg-muted'
              }`}
            />
            {idx < STATUS_STEPS.length - 1 && <div className="w-0.5" />}
          </div>
        ))}
      </div>
      <div className="flex justify-between">
        {STATUS_STEPS.map((step, idx) => (
          <span
            key={step}
            className={`text-[10px] font-medium ${
              idx === currentIdx ? 'text-primary' : idx < currentIdx ? 'text-muted-foreground' : 'text-muted-foreground/50'
            }`}
          >
            {STATUS_STEP_LABEL[step]}
          </span>
        ))}
      </div>
    </div>
  );
}

function QrisUrlPanel({
  orderId,
  preloadedUrl,
  preloadedExpiry,
}: {
  orderId: string;
  preloadedUrl?: string | null;
  preloadedExpiry?: string | null;
}) {
  const qrisInfo = useQrisInfo();
  const [copied, setCopied] = useState(false);

  const qrisUrl = preloadedUrl ?? qrisInfo.data?.data?.qrisUrl ?? null;
  const expiryTime = preloadedExpiry ?? qrisInfo.data?.data?.expiryTime ?? null;

  const handleCopy = (url: string) => {
    void navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!qrisUrl && !qrisInfo.isPending) {
    return (
      <button
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        onClick={() => qrisInfo.mutate(orderId)}
        disabled={qrisInfo.isPending}
      >
        <QrCode className="h-3.5 w-3.5" />
        Lihat URL QRIS (Simulator)
      </button>
    );
  }

  if (qrisInfo.isPending) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
        Mengambil URL QRIS...
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/30 p-3 space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <QrCode className="h-3.5 w-3.5" />
        URL QRIS untuk Payment Simulator
      </div>
      <div className="flex items-center gap-2">
        <p className="text-xs text-foreground/70 flex-1 min-w-0 truncate font-mono">{qrisUrl}</p>
        <button
          onClick={() => qrisUrl && handleCopy(qrisUrl)}
          className="shrink-0 h-7 w-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors"
          title="Copy URL"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
        </button>
      </div>
      {expiryTime && (
        <p className="text-[10px] text-muted-foreground">Kadaluarsa: {expiryTime}</p>
      )}
    </div>
  );
}

export function CustomerOrdersPage() {
  const { accessToken, user } = useAuthStore();
  const qc = useQueryClient();

  const { data: orders = [], isLoading } = useMyOrders();

  const refresh = useCallback(() => {
    void qc.invalidateQueries({ queryKey: orderKeys.mine });
  }, [qc]);

  const { pay, isPending: isPayPending, lastQrisInfo } = useSnapPay();
  const checkStatus = useCheckPaymentStatus(refresh);

  useEffect(() => {
    if (!accessToken || !user) return;
    wsClient.connect(`customer-${user.id}`, accessToken);
    wsClient.on('ORDER_STATUS_UPDATED', refresh);
    wsClient.on('PAYMENT_CONFIRMED', refresh);
    return () => {
      wsClient.off('ORDER_STATUS_UPDATED', refresh);
      wsClient.off('PAYMENT_CONFIRMED', refresh);
    };
  }, [accessToken, user, refresh]);

  return (
    <div className="flex flex-col">
      <div className="border-b px-4 py-3 max-w-lg mx-auto w-full">
        <h1 className="font-bold text-lg">Pesanan Saya</h1>
        {orders.length > 0 && (
          <p className="text-xs text-muted-foreground">{orders.length} pesanan</p>
        )}
      </div>

      <div className="max-w-lg mx-auto w-full px-4 py-4 space-y-3">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4 space-y-3">
                <div className="flex justify-between">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
          ))
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Belum ada pesanan"
            description="Yuk, pesan sekarang dan pantau statusnya di sini"
            action={
              <Link to="/menu">
                <Button>Mulai Pesan</Button>
              </Link>
            }
          />
        ) : (
          orders.map((order) => (
            <Card key={order.id} className="overflow-hidden">
              <CardContent className="p-4 space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-sm">
                      {order.table ? `Meja ${order.table.number}` : 'Takeaway'}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDate(order.createdAt)}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>

                {/* Progress */}
                <OrderProgressBar status={order.status} />

                <Separator />

                {/* Items */}
                <div className="space-y-1.5">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between items-start text-sm">
                      <span className="text-foreground/80 flex-1 min-w-0">
                        {item.menu.name}
                        {item.variant && (
                          <Badge variant="outline" className="ml-1.5 text-[10px] py-0 font-normal">{item.variant.name}</Badge>
                        )}
                        <span className="text-muted-foreground"> ×{item.quantity}</span>
                      </span>
                      <span className="font-medium ml-3 shrink-0">
                        {formatCurrency(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="flex justify-between font-bold text-sm">
                  <span>Total</span>
                  <span className="text-primary">{formatCurrency(order.totalAmount)}</span>
                </div>

                {/* Payment section */}
                {order.status !== 'DIBATALKAN' && (
                  <>
                    <Separator />
                    {order.payment?.status === 'DIKONFIRMASI' ? (
                      <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span className="font-medium">Pembayaran dikonfirmasi</span>
                      </div>
                    ) : order.payment?.status === 'MENUNGGU' ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          <span>Menunggu konfirmasi pembayaran</span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            className="flex-1 h-10 gap-2"
                            onClick={() => pay(order.id, { onSuccess: refresh, onPending: refresh })}
                            disabled={isPayPending || checkStatus.isPending}
                          >
                            <CreditCard className="h-4 w-4" />
                            Bayar Sekarang
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-10 w-10 shrink-0"
                            title="Cek status pembayaran"
                            onClick={() => checkStatus.mutate(order.id)}
                            disabled={checkStatus.isPending || isPayPending}
                          >
                            <RefreshCw className={`h-4 w-4 ${checkStatus.isPending ? 'animate-spin' : ''}`} />
                          </Button>
                        </div>
                        <QrisUrlPanel
                          orderId={order.id}
                          preloadedUrl={lastQrisInfo?.orderId === order.id ? lastQrisInfo.qrisUrl : null}
                          preloadedExpiry={lastQrisInfo?.orderId === order.id ? lastQrisInfo.qrisExpiry : null}
                        />
                      </div>
                    ) : order.payment?.status === 'DITOLAK' ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>Pembayaran kadaluarsa atau ditolak</span>
                        </div>
                        <Button
                          className="w-full h-10 gap-2"
                          onClick={() => pay(order.id, { onSuccess: refresh, onPending: refresh })}
                          disabled={isPayPending}
                        >
                          <CreditCard className="h-4 w-4" />
                          Coba Bayar Lagi
                        </Button>
                      </div>
                    ) : (
                      <Button
                        className="w-full h-10 gap-2"
                        onClick={() => pay(order.id, { onSuccess: refresh, onPending: refresh })}
                        disabled={isPayPending}
                      >
                        <CreditCard className="h-4 w-4" />
                        Bayar Sekarang
                      </Button>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
