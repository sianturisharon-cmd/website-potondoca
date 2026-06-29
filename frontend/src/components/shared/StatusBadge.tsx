import { cn } from '@/lib/utils';
import type { OrderStatus, StockStatus, TableStatus } from '@/types';
import { ORDER_STATUS_LABEL, STOCK_STATUS_LABEL } from '@/lib/utils';

// ─── Order Status ──────────────────────────────────────────────────────────────
const ORDER_STYLE: Record<OrderStatus, { badge: string; dot: string }> = {
  MENUNGGU:   { badge: 'bg-slate-100 text-slate-600 border-slate-200',    dot: 'bg-slate-400' },
  DITERIMA:   { badge: 'bg-blue-50 text-blue-700 border-blue-200',        dot: 'bg-blue-500' },
  DIPROSES:   { badge: 'bg-amber-50 text-amber-700 border-amber-200',     dot: 'bg-amber-500' },
  SIAP:       { badge: 'bg-green-50 text-green-700 border-green-200',     dot: 'bg-green-500' },
  SELESAI:    { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  DIBATALKAN: { badge: 'bg-red-50 text-red-600 border-red-200',           dot: 'bg-red-500' },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const s = ORDER_STYLE[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium', s.badge)}>
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', s.dot)} />
      {ORDER_STATUS_LABEL[status]}
    </span>
  );
}

// ─── Stock Status ──────────────────────────────────────────────────────────────
const STOCK_STYLE: Record<StockStatus, { badge: string; dot: string }> = {
  TERSEDIA: { badge: 'bg-green-50 text-green-700 border-green-200',  dot: 'bg-green-500' },
  MENIPIS:  { badge: 'bg-amber-50 text-amber-700 border-amber-200',  dot: 'bg-amber-500' },
  HABIS:    { badge: 'bg-red-50 text-red-600 border-red-200',        dot: 'bg-red-500' },
};

export function StockStatusBadge({ status }: { status: StockStatus }) {
  const s = STOCK_STYLE[status];
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium', s.badge)}>
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', s.dot)} />
      {STOCK_STATUS_LABEL[status]}
    </span>
  );
}

// ─── Table Status ──────────────────────────────────────────────────────────────
export function TableStatusBadge({ status }: { status: TableStatus }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
      status === 'TERSEDIA'
        ? 'bg-green-50 text-green-700 border-green-200'
        : 'bg-orange-50 text-orange-700 border-orange-200'
    )}>
      <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', status === 'TERSEDIA' ? 'bg-green-500' : 'bg-orange-500')} />
      {status === 'TERSEDIA' ? 'Tersedia' : 'Terisi'}
    </span>
  );
}
