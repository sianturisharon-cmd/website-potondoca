import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { orderApi, type CreateManualOrderPayload, type CreateOrderPayload } from '@/api/order.api';
import type { OrderStatus } from '@/types';
import { toast } from 'sonner';

export const orderKeys = {
  all: ['orders'] as const,
  filtered: (params: object) => ['orders', params] as const,
  mine: ['orders', 'my'] as const,
  detail: (id: string) => ['orders', id] as const,
};

export function useOrders(params?: { status?: OrderStatus; type?: string; date?: string }) {
  return useQuery({
    queryKey: orderKeys.filtered(params ?? {}),
    queryFn: () => orderApi.getAll(params),
    select: (res) => res.data ?? [],
  });
}

export function useMyOrders() {
  return useQuery({
    queryKey: orderKeys.mine,
    queryFn: () => orderApi.getMyOrders(),
    select: (res) => res.data ?? [],
    refetchInterval: 10000, // fallback polling jika WS putus
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => orderApi.getById(id),
    select: (res) => res.data,
    enabled: !!id,
  });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateOrderPayload) => orderApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orderKeys.all });
      toast.success('Pesanan berhasil dibuat');
    },
    onError: () => toast.error('Gagal membuat pesanan'),
  });
}

export function useCreateManualOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateManualOrderPayload) => orderApi.createManual(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orderKeys.all });
      toast.success('Pesanan manual berhasil dibuat');
    },
    onError: () => toast.error('Gagal membuat pesanan'),
  });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      orderApi.updateStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: orderKeys.all });
      toast.success('Status pesanan diupdate');
    },
    onError: () => toast.error('Gagal mengupdate status'),
  });
}
