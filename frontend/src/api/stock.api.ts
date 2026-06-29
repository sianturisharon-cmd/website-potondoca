import api from '@/lib/axios';
import type { ApiResponse, Ingredient, Stock } from '@/types';

export interface CreateIngredientPayload {
  name: string;
  unit: string;
  initialQuantity?: number;
  minQuantity?: number;
}

export interface UpdateIngredientPayload {
  name?: string;
  unit?: string;
  minQuantity?: number;
}

export interface StockAdjustPayload {
  type: 'MASUK' | 'KELUAR';
  quantity: number;
  note?: string;
}

export const stockApi = {
  getAll: (search?: string) =>
    api
      .get<ApiResponse<(Ingredient & { stock: Stock | null })[]>>('/ingredients', {
        params: search ? { search } : undefined,
      })
      .then((r) => r.data),

  getById: (id: string) =>
    api
      .get<ApiResponse<Ingredient & { stock: Stock | null }>>(`/ingredients/${id}`)
      .then((r) => r.data),

  getLowStocks: () =>
    api.get<ApiResponse<Stock[]>>('/ingredients/low').then((r) => r.data),

  create: (payload: CreateIngredientPayload) =>
    api.post<ApiResponse<Ingredient>>('/ingredients', payload).then((r) => r.data),

  update: (id: string, payload: UpdateIngredientPayload) =>
    api.put<ApiResponse<Ingredient>>(`/ingredients/${id}`, payload).then((r) => r.data),

  adjustStock: (id: string, payload: StockAdjustPayload) =>
    api.patch<ApiResponse<Stock>>(`/ingredients/${id}/adjust`, payload).then((r) => r.data),

  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/ingredients/${id}`).then((r) => r.data),
};
