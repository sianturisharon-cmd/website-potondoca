import { useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable } from '@/components/shared/DataTable';
import { OrderStatusBadge } from '@/components/shared/StatusBadge';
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
import { useOrders } from '@/hooks/useOrder';
import type { Order, OrderStatus } from '@/types';
import { formatCurrency, formatDate, ORDER_STATUS_LABEL } from '@/lib/utils';
import { Eye, MapPin, User, Clock } from 'lucide-react';

const STATUS_OPTIONS: Array<{ label: string; value: OrderStatus | '' }> = [
  { label: 'Semua Status', value: '' },
  { label: ORDER_STATUS_LABEL.MENUNGGU, value: 'MENUNGGU' },
  { label: ORDER_STATUS_LABEL.DITERIMA, value: 'DITERIMA' },
  { label: ORDER_STATUS_LABEL.DIPROSES, value: 'DIPROSES' },
  { label: ORDER_STATUS_LABEL.SIAP, value: 'SIAP' },
  { label: ORDER_STATUS_LABEL.SELESAI, value: 'SELESAI' },
  { label: ORDER_STATUS_LABEL.DIBATALKAN, value: 'DIBATALKAN' },
];

export function OrdersPage() {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | ''>('');
  const [detailOrder, setDetailOrder] = useState<Order | null>(null);

  const { data: orders = [], isLoading } = useOrders({
    status: statusFilter || undefined,
  });

  const columns: ColumnDef<Order>[] = [
    {
      accessorKey: 'createdAt',
      header: 'Waktu',
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          {formatDate(row.original.createdAt)}
        </div>
      ),
    },
    {
      accessorKey: 'customerName',
      header: 'Pelanggan',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0">
            <User className="h-3.5 w-3.5 text-muted-foreground" />
          </div>
          <div>
            <p className="text-sm font-medium">{row.original.customerName}</p>
            <Badge variant="outline" className="text-xs font-normal mt-0.5">
              {row.original.type === 'APP' ? 'Aplikasi' : 'Manual'}
            </Badge>
          </div>
        </div>
      ),
    },
    {
      accessorKey: 'table',
      header: 'Meja',
      cell: ({ row }) => (
        <div className="flex items-center gap-1 text-sm">
          {row.original.table ? (
            <>
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              Meja {row.original.table.number}
            </>
          ) : (
            <span className="text-muted-foreground">Takeaway</span>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <OrderStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'totalAmount',
      header: 'Total',
      cell: ({ row }) => (
        <span className="text-sm font-semibold">{formatCurrency(row.original.totalAmount)}</span>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDetailOrder(row.original)}>
          <Eye className="h-3.5 w-3.5" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6 overflow-y-auto h-full">
      <PageHeader
        title="Kelola Pesanan"
        description={`${orders.length} pesanan ditemukan`}
      />

      <Select
        value={statusFilter || 'all'}
        onValueChange={(v) => setStatusFilter(v === 'all' ? '' : (v as OrderStatus))}
      >
        <SelectTrigger className="w-52">
          <SelectValue placeholder="Semua Status" />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((s) => (
            <SelectItem key={s.value || 'all'} value={s.value || 'all'}>
              {s.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <DataTable columns={columns} data={orders} isLoading={isLoading} emptyText="Tidak ada pesanan" />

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
                  <p className="text-xs text-muted-foreground mb-1">Status</p>
                  <OrderStatusBadge status={detailOrder.status} />
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground mb-1">Meja</p>
                  <p className="text-sm font-semibold">
                    {detailOrder.table ? `Meja ${detailOrder.table.number}` : 'Takeaway'}
                  </p>
                </div>
                <div className="rounded-lg bg-muted/40 p-3">
                  <p className="text-xs text-muted-foreground mb-1">Waktu</p>
                  <p className="text-sm font-semibold">{formatDate(detailOrder.createdAt)}</p>
                </div>
              </div>

              <Separator />

              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide text-xs">Item Pesanan</p>
                {detailOrder.items.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">
                        {item.menu.name}
                        {item.variant && (
                          <Badge variant="outline" className="ml-1.5 text-xs font-normal">{item.variant.name}</Badge>
                        )}
                      </p>
                      {item.notes && (
                        <p className="text-xs text-muted-foreground mt-0.5 italic">"{item.notes}"</p>
                      )}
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
