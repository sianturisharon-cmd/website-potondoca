import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { tableApi } from '@/api/table.api';
import type { TableStatus } from '@/types';

export const tableKeys = {
  all: ['tables'] as const,
};

export const useTables = () =>
  useQuery({
    queryKey: tableKeys.all,
    queryFn: () => tableApi.getAll(),
    select: (res) => res.data ?? [],
  });

export const useCreateTable = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: { number: number }) => tableApi.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: tableKeys.all }),
  });
};

export const useUpdateTableStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TableStatus }) =>
      tableApi.updateStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: tableKeys.all }),
  });
};

export const useDeleteTable = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => tableApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: tableKeys.all }),
  });
};
