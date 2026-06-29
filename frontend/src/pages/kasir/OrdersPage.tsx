import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useOrders, useUpdateOrderStatus, orderKeys } from '@/hooks/useOrder';
import { useSyncPaymentStatus, useQrisInfo } from '@/hooks/usePayment';
import { useAuthStore } from '@/stores/auth.store';
import { wsClient } from '@/lib/websocket';
import type { Order, OrderStatus } from '@/types';
import { formatCurrency, formatDate, ORDER_STATUS_LABEL } from '@/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { Eye, Clock, MapPin, Wifi, ShoppingBag, CheckCircle2, X, Banknote, AlertCircle, RefreshCw, QrCode, Copy, Check } from 'lucide-react';

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  MENUNGGU: 'DITERIMA',  // manual orders only — APP orders auto-accept on payment
  DITERIMA: 'SIAP',
  SIAP: 'SELESAI',
};

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  MENUNGGU: 'Terima Pesanan',
  DITERIMA: 'Tandai Siap',
  SIAP: 'Selesai & Diserahkan',
};

const STATUS_STYLE: Record<OrderStatus, {
  border: string; badge: string; badgeDot: string; avatar: string;
}> = {
  MENUNGGU:   { border: 'border-t-amber-400',   badge: 'bg-amber-50 text-amber-700 border-amber-200',     badgeDot: 'bg-amber-400',   avatar: 'bg-amber-400' },
  DITERIMA:   { border: 'border-t-blue-500',    badge: 'bg-blue-50 text-blue-700 border-blue-200',         badgeDot: 'bg-blue-500',    avatar: 'bg-blue-500' },
  DIPROSES:   { border: 'border-t-orange-500',  badge: 'bg-orange-50 text-orange-700 border-orange-200',   badgeDot: 'bg-orange-500',  avatar: 'bg-orange-500' },
  SIAP:       { border: 'border-t-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', badgeDot: 'bg-emerald-500', avatar: 'bg-emerald-500' },
  SELESAI:    { border: 'border-t-amber-600',   badge: 'bg-amber-50 text-amber-800 border-amber-200',      badgeDot: 'bg-amber-600',   avatar: 'bg-amber-600' },
  DIBATALKAN: { border: 'border-t-rose-500',    badge: 'bg-rose-50 text-rose-700 border-rose-200',         badgeDot: 'bg-rose-500',    avatar: 'bg-rose-500' },
};

function QrisUrlPopover({ orderId }: { orderId: string }) {
  const qrisInfo = useQrisInfo();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const handleOpen = () => {
    setOpen(true);
    if (!qrisInfo.data) qrisInfo.mutate(orderId);
  };

  const handleCopy = (url: string) => {
    void navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="relative" ref={panelRef}>
      <button
        onClick={handleOpen}
        title="Lihat URL QRIS untuk simulator"
        className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700 hover:bg-violet-100 transition-colors"
      >
        <QrCode className="h-3 w-3" />
        URL QRIS
      </button>
      {open && (
        <div className="absolute bottom-full right-0 mb-2 z-50 w-72 rounded-xl border bg-popover shadow-lg p-3 space-y-2">
          <p className="text-xs font-semibold">URL QRIS (Payment Simulator)</p>
          {qrisInfo.isPending ? (
            <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              Mengambil URL...
            </div>
          ) : qrisInfo.data?.data?.qrisUrl ? (
            <>
              <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-2">
                <p className="text-[11px] font-mono text-foreground/70 flex-1 min-w-0 break-all line-clamp-2">
                  {qrisInfo.data.data.qrisUrl}
                </p>
                <button
                  onClick={() => handleCopy(qrisInfo.data!.data!.qrisUrl!)}
                  className="shrink-0 h-7 w-7 rounded-md flex items-center justify-center hover:bg-muted transition-colors"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
              {qrisInfo.data.data.expiryTime && (
                <p className="text-[10px] text-muted-foreground">Kadaluarsa: {qrisInfo.data.data.expiryTime}</p>
              )}
            </>
          ) : (
            <p className="text-xs text-muted-foreground py-1">Tidak ada URL QRIS tersedia</p>
          )}
        </div>
      )}
    </div>
  );
}

export function KasirOrdersPage() {
  const { accessToken } = useAuthStore();
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const updateStatus = useUpdateOrderStatus();
  const [wsConnected, setWsConnected] = useState(false);

  const { data: orders = [], isLoading } = useOrders({
    status: statusFilter || undefined,
  });

  const refresh = useCallback(() => {
    void qc.invalidateQueries({ queryKey: orderKeys.all });
  }, [qc]);

  const syncPayment = useSyncPaymentStatus(refresh);

  useEffect(() => {
    if (!accessToken) return;
    wsClient.connect('kasir', accessToken);
    wsClient.on('ORDER_CREATED', refresh);
    wsClient.on('ORDER_STATUS_UPDATED', refresh);
    wsClient.on('PAYMENT_CONFIRMED', refresh);
    startTransition(() => setWsConnected(true));
    return () => {
      wsClient.off('ORDER_CREATED', refresh);
      wsClient.off('ORDER_STATUS_UPDATED', refresh);
      wsClient.off('PAYMENT_CONFIRMED', refresh);
    };
  }, [accessToken, refresh]);

  return (
    <div className="space-y-6 overflow-y-auto h-full">
      <PageHeader
        title="Pesanan Masuk"
        description={wsConnected ? 'Update real-time aktif' : undefined}
        action={
          wsConnected ? (
            <div className="flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-full px-3 py-1.5">
              <Wifi className="h-3.5 w-3.5" />
              Live
            </div>
          ) : undefined
        }
      />

      {/* Filter */}
      <div className="flex gap-3">
        <Select
          value={statusFilter || 'all'}
          onValueChange={(v) => setStatusFilter(v === 'all' ? '' : (v as OrderStatus))}
          items={[
            { value: 'all', label: 'Semua Status' },
            ...(Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).map((s) => ({ value: s, label: ORDER_STATUS_LABEL[s] })),
          ]}
        >
          <SelectTrigger className="w-52">
            <SelectValue placeholder="Semua Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            {(Object.keys(ORDER_STATUS_LABEL) as OrderStatus[]).map((s) => (
              <SelectItem key={s} value={s}>{ORDER_STATUS_LABEL[s]}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Order Cards */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border bg-card overflow-hidden">
              <Skeleton className="h-1.5 w-full" />
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <Skeleton className="h-10 w-10 rounded-full shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                  <Skeleton className="h-6 w-16 rounded-full" />
                </div>
                <Skeleton className="h-16 w-full rounded-lg" />
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-muted mb-4">
            <Clock className="h-6 w-6 text-muted-foreground" />
          </div>
          <p className="font-medium">Tidak ada pesanan</p>
          <p className="text-sm text-muted-foreground mt-1">
            {statusFilter ? `Tidak ada pesanan dengan status "${ORDER_STATUS_LABEL[statusFilter]}"` : 'Belum ada pesanan masuk'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {orders.map((order) => {
            const nextStatus = NEXT_STATUS[order.status];
            const style = STATUS_STYLE[order.status];
            const initials = order.customerName.slice(0, 2).toUpperCase();
            const isDone = order.status === 'SELESAI' || order.status === 'DIBATALKAN';
            return (
              <div
                key={order.id}
                className={`rounded-xl border-t-4 border bg-card shadow-sm hover:shadow-md transition-all duration-200 flex flex-col ${style.border} ${isDone ? 'opacity-75' : ''}`}
              >
                {/* Status row */}
                <div className="flex items-center justify-between px-4 pt-3 pb-2">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${style.badge}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${style.badgeDot}`} />
                    {ORDER_STATUS_LABEL[order.status]}
                  </span>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {order.table ? (
                      <span className="flex items-center gap-0.5 font-medium">
                        <MapPin className="h-3 w-3" />
                        Meja {order.table.number}
                      </span>
                    ) : (
                      <span className="flex items-center gap-0.5">
                        <ShoppingBag className="h-3 w-3" />
                        Takeaway
                      </span>
                    )}
                    <span className="text-muted-foreground/30">·</span>
                    <span>{formatDate(order.createdAt)}</span>
                  </div>
                </div>

                {/* Customer row */}
                <div className="flex items-center gap-2.5 px-4 pb-3">
                  <div className={`h-9 w-9 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-white ${style.avatar}`}>
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm leading-tight truncate">{order.customerName}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {order.items.reduce((s, i) => s + i.quantity, 0)} item
                      {order.type === 'MANUAL' && <span className="ml-1.5 text-muted-foreground/70">· Manual</span>}
                    </p>
                  </div>
                  <button
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
                    onClick={() => setDetailOrder(order)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Separator />

                {/* Items */}
                <div className="px-4 py-3 space-y-1.5 flex-1">
                  {order.items.slice(0, 3).map((item) => (
                    <div key={item.id} className="flex items-baseline justify-between gap-2">
                      <span className="text-sm truncate flex-1">
                        {item.menu.name}
                        {item.variant && <span className="text-muted-foreground text-xs"> · {item.variant.name}</span>}
                      </span>
                      <span className="text-xs font-bold tabular-nums shrink-0 text-muted-foreground">×{item.quantity}</span>
                    </div>
                  ))}
                  {order.items.length > 3 && (
                    <p className="text-xs text-muted-foreground italic">+{order.items.length - 3} item lainnya</p>
                  )}
                </div>

                <Separator />

                {/* Total + actions */}
                <div className="px-4 py-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-lg font-bold text-primary tabular-nums">{formatCurrency(order.totalAmount)}</span>
                    {order.type === 'MANUAL' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        <Banknote className="h-3 w-3" />
                        Tunai
                      </span>
                    ) : order.payment?.status === 'DIKONFIRMASI' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                        <CheckCircle2 className="h-3 w-3" />
                        Lunas
                      </span>
                    ) : order.payment?.status === 'MENUNGGU' ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => syncPayment.mutate(order.id)}
                          disabled={syncPayment.isPending}
                          title="Sinkronisasi status dari Midtrans"
                          className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 hover:bg-amber-100 transition-colors disabled:opacity-60"
                        >
                          <RefreshCw className={`h-3 w-3 ${syncPayment.isPending ? 'animate-spin' : ''}`} />
                          Menunggu QRIS
                        </button>
                        <QrisUrlPopover orderId={order.id} />
                      </div>
                    ) : order.payment?.status === 'DITOLAK' ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                        <AlertCircle className="h-3 w-3" />
                        Kadaluarsa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                        <AlertCircle className="h-3 w-3" />
                        Belum Bayar
                      </span>
                    )}
                  </div>
                  {(nextStatus || order.status === 'MENUNGGU') && (
                    <div className="flex gap-2">
                      {order.status === 'MENUNGGU' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-none h-9 px-3 text-rose-600 border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                          disabled={updateStatus.isPending}
                          onClick={() => updateStatus.mutate({ id: order.id, status: 'DIBATALKAN' })}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {nextStatus && (
                        <Button
                          size="sm"
                          className="flex-1 h-9 gap-1.5"
                          disabled={updateStatus.isPending}
                          onClick={() => updateStatus.mutate({ id: order.id, status: nextStatus })}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {NEXT_LABEL[order.status]}
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!detailOrder} onOpenChange={(open) => !open && setDetailOrder(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Detail Pesanan</DialogTitle>
          </DialogHeader>
          {detailOrder && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground mb-1">Pelanggan</p>
                  <p className="text-sm font-semibold">{detailOrder.customerName}</p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground mb-1">Meja</p>
                  <p className="text-sm font-semibold">
                    {detailOrder.table ? `Meja ${detailOrder.table.number}` : 'Takeaway'}
                  </p>
                </div>
                {detailOrder.notes && (
                  <div className="col-span-2 rounded-lg bg-amber-50 border border-amber-200 p-3">
                    <p className="text-xs text-amber-700 font-medium mb-1">Catatan</p>
                    <p className="text-sm">{detailOrder.notes}</p>
                  </div>
                )}
              </div>

              <Separator />

              <div className="space-y-2.5">
                {detailOrder.items.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {item.menu.name}
                        {item.variant && (
                          <Badge variant="outline" className="ml-1.5 text-xs font-normal">{item.variant.name}</Badge>
                        )}
                      </p>
                      {item.notes && <p className="text-xs text-muted-foreground italic mt-0.5">"{item.notes}"</p>}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-medium">{formatCurrency(item.price * item.quantity)}</p>
                      <p className="text-xs text-muted-foreground">{item.quantity}× {formatCurrency(item.price)}</p>
                    </div>
                  </div>
                ))}
              </div>

              <Separator />
              <div className="flex justify-between items-center">
                <span className="font-semibold">Total</span>
                <span className="text-lg font-bold">{formatCurrency(detailOrder.totalAmount)}</span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
