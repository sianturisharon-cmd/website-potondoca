import api from '@/lib/axios';
import type { ApiResponse, Menu } from '@/types';

export interface CreateMenuPayload {
  categoryId: string;
  name: string;
  description?: string;
  basePrice: number;
  isAvailable?: boolean;
  variants?: Array<{ name: 'Regular' | 'Large'; price: number; isActive?: boolean }>;
}

export interface UpdateMenuPayload {
  categoryId?: string;
  name?: string;
  description?: string;
  basePrice?: number;
  isAvailable?: boolean;
}

export interface UpsertVariantsPayload {
  variants: Array<{ name: 'Regular' | 'Large'; price: number; isActive?: boolean }>;
}

export const menuApi = {
  getAll: (params?: { categoryId?: string; search?: string; isAvailable?: boolean }) =>
    api.get<ApiResponse<Menu[]>>('/menus', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<Menu>>(`/menus/${id}`).then((r) => r.data),

  create: (payload: CreateMenuPayload) =>
    api.post<ApiResponse<Menu>>('/menus', payload).then((r) => r.data),

  update: (id: string, payload: UpdateMenuPayload) =>
    api.put<ApiResponse<Menu>>(`/menus/${id}`, payload).then((r) => r.data),

  upsertVariants: (id: string, payload: UpsertVariantsPayload) =>
    api.put<ApiResponse<Menu>>(`/menus/${id}/variants`, payload).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/menus/${id}`).then((r) => r.data),
};
