import api from '@/lib/axios';
import type { ApiResponse, Category } from '@/types';

export const categoryApi = {
  getAll: () =>
    api.get<ApiResponse<Category[]>>('/categories').then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<Category>>(`/categories/${id}`).then((r) => r.data),

  create: (payload: { name: string }) =>
    api.post<ApiResponse<Category>>('/categories', payload).then((r) => r.data),

  update: (id: string, payload: { name: string }) =>
    api.put<ApiResponse<Category>>(`/categories/${id}`, payload).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/categories/${id}`).then((r) => r.data),
};
