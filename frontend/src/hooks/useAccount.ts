import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { accountApi, type CreateKasirPayload, type UpdateKasirPayload } from '@/api/account.api';
import { toast } from 'sonner';

export const accountKeys = {
  all: (params?: object) => ['accounts', params ?? {}] as const,
  detail: (id: string) => ['accounts', id] as const,
};

export function useAccounts(params?: { page?: number; limit?: number; search?: string }) {
  return useQuery({
    queryKey: accountKeys.all(params),
    queryFn: () => accountApi.getAll(params),
    select: (res) => res.data,
  });
}

export function useCreateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateKasirPayload) => accountApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      toast.success('Akun kasir berhasil dibuat');
    },
    onError: () => toast.error('Gagal membuat akun kasir'),
  });
}

export function useUpdateAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & UpdateKasirPayload) =>
      accountApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      toast.success('Akun kasir berhasil diupdate');
    },
    onError: () => toast.error('Gagal mengupdate akun kasir'),
  });
}

export function useDeleteAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => accountApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      toast.success('Akun kasir berhasil dihapus');
    },
    onError: () => toast.error('Gagal menghapus akun kasir'),
  });
}
