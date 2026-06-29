import api from '@/lib/axios';
import type { ApiResponse, PaginatedResult, User } from '@/types';

export interface CreateKasirPayload {
  name: string;
  phone: string;
  username: string;
  password: string;
}

export interface UpdateKasirPayload {
  name?: string;
  phone?: string;
  username?: string;
  password?: string;
  isActive?: boolean;
}

export const accountApi = {
  getAll: (params?: { page?: number; limit?: number; search?: string }) =>
    api
      .get<ApiResponse<PaginatedResult<User>>>('/accounts', { params })
      .then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<User>>(`/accounts/${id}`).then((r) => r.data),

  create: (payload: CreateKasirPayload) =>
    api.post<ApiResponse<User>>('/accounts', payload).then((r) => r.data),

  update: (id: string, payload: UpdateKasirPayload) =>
    api.put<ApiResponse<User>>(`/accounts/${id}`, payload).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/accounts/${id}`).then((r) => r.data),
};
