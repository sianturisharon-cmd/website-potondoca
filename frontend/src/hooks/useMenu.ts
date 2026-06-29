import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { menuApi, type CreateMenuPayload, type UpdateMenuPayload } from '@/api/menu.api';
import { toast } from 'sonner';

export const menuKeys = {
  all: ['menus'] as const,
  filtered: (params: object) => ['menus', params] as const,
  detail: (id: string) => ['menus', id] as const,
};

export function useMenus(params?: { categoryId?: string; search?: string; isAvailable?: boolean }) {
  return useQuery({
    queryKey: menuKeys.filtered(params ?? {}),
    queryFn: () => menuApi.getAll(params),
    select: (res) => res.data ?? [],
  });
}

export function useMenu(id: string) {
  return useQuery({
    queryKey: menuKeys.detail(id),
    queryFn: () => menuApi.getById(id),
    select: (res) => res.data,
    enabled: !!id,
  });
}

export function useCreateMenu() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateMenuPayload) => menuApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.all });
      toast.success('Menu berhasil ditambahkan');
    },
    onError: () => toast.error('Gagal menambahkan menu'),
  });
}

export function useUpdateMenu() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string } & UpdateMenuPayload) =>
      menuApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.all });
      toast.success('Menu berhasil diupdate');
    },
    onError: () => toast.error('Gagal mengupdate menu'),
  });
}

export function useDeleteMenu() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => menuApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: menuKeys.all });
      toast.success('Menu berhasil dihapus');
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Gagal menghapus menu';
      toast.error(msg);
    },
  });
}
