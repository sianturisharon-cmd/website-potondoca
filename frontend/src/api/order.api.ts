import api from '@/lib/axios';
import type { ApiResponse, Order, OrderStatus } from '@/types';

export interface CreateOrderPayload {
  tableId?: string;
  notes?: string;
  promoCode?: string;
  items: Array<{ menuId: string; variantId?: string; quantity: number; notes?: string }>;
}

export interface CreateManualOrderPayload {
  customerName: string;
  tableId: string;
  notes?: string;
  promoId?: string;
  items: Array<{ menuId: string; variantId?: string; quantity: number; notes?: string }>;
}

export const orderApi = {
  getAll: (params?: { status?: OrderStatus; type?: string; date?: string }) =>
    api.get<ApiResponse<Order[]>>('/orders', { params }).then((r) => r.data),

  getById: (id: string) =>
    api.get<ApiResponse<Order>>(`/orders/${id}`).then((r) => r.data),

  getMyOrders: () =>
    api.get<ApiResponse<Order[]>>('/orders/my').then((r) => r.data),

  create: (payload: CreateOrderPayload) =>
    api.post<ApiResponse<Order>>('/orders', payload).then((r) => r.data),

  createManual: (payload: CreateManualOrderPayload) =>
    api.post<ApiResponse<Order>>('/orders/manual', payload).then((r) => r.data),

  updateStatus: (id: string, status: OrderStatus) =>
    api.patch<ApiResponse<Order>>(`/orders/${id}/status`, { status }).then((r) => r.data),
};
