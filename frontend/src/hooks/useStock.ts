import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  stockApi,
  type CreateIngredientPayload,
  type StockAdjustPayload,
  type UpdateIngredientPayload,
} from '@/api/stock.api';
import { toast } from 'sonner';

export const stockKeys = {
  all: (search?: string) => ['ingredients', search ?? ''] as const,
  low: ['ingredients', 'low'] as const,
  detail: (id: string) => ['ingredients', id] as const,
};

export function useIngredients(search?: string) {
  return useQuery({
    queryKey: stockKeys.all(search),
    queryFn: () => stockApi.getAll(search),
    select: (res) => res.data ?? [],
  });
}

export function useLowStocks() {
  return useQuery({
    queryKey: stockKeys.low,
    queryFn: () => stockApi.getLowStocks(),
    select: (res) => res.data ?? [],
  });
}

export function useCreateIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateIngredientPayload) => stockApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ingredients'] });
      toast.success('Bahan berhasil ditambahkan');
    },
    onError: () => toast.error('Gagal menambahkan bahan'),
  });
}

export function useUpdateIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & UpdateIngredientPayload) =>
      stockApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ingredients'] });
      toast.success('Bahan berhasil diupdate');
    },
    onError: () => toast.error('Gagal mengupdate bahan'),
  });
}

export function useAdjustStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & StockAdjustPayload) =>
      stockApi.adjustStock(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ingredients'] });
      toast.success('Stok berhasil diupdate');
    },
    onError: () => toast.error('Gagal mengupdate stok'),
  });
}

export function useDeleteIngredient() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => stockApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['ingredients'] });
      toast.success('Bahan berhasil dihapus');
    },
    onError: () => toast.error('Gagal menghapus bahan'),
  });
}
