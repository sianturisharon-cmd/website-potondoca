import api from '@/lib/axios';
import type { ApiResponse, Table, TableStatus } from '@/types';

export const tableApi = {
  getAll: () =>
    api.get<ApiResponse<Table[]>>('/tables').then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<Table>>(`/tables/${id}`).then((r) => r.data),

  create: (payload: { number: number }) =>
    api.post<ApiResponse<Table>>('/tables', payload).then((r) => r.data),

  updateStatus: (id: string, status: TableStatus) =>
    api.patch<ApiResponse<Table>>(`/tables/${id}/status`, { status }).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/tables/${id}`).then((r) => r.data),
};
