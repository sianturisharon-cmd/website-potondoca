
import api from '@/lib/axios';
import type { ApiResponse, Promo, PromoValidationResult } from '../types';

export interface CreatePromoPayload {
  name: string;
  description?: string;
  code?: string;
  type: 'PERCENTAGE' | 'FIXED_AMOUNT';
  value: number;
  minOrder?: number;
  maxDiscount?: number;
  scope: 'ALL' | 'CATEGORY' | 'MENU';
  categoryId?: string;
  menuId?: string;
  nameStartsWith?: string;
  dayOfWeek?: string;
  timeStart?: string;
  timeEnd?: string;
  startDate: string;
  endDate: string;
  usageLimit?: number;
  perCustomerLimit?: number;
  isActive?: boolean;
}

export interface ValidatePromoPayload {
  code?: string;
  items: Array<{
    menuId: string;
    categoryId: string;
    price: number;
    quantity: number;
  }>;
}

export const promoApi = {
  getAll: async () => {
    const { data } = await api.get<ApiResponse<Promo[]>>('/promos');
    return data.data!;
  },

  getActive: async () => {
    const { data } = await api.get<ApiResponse<Promo[]>>('/promos/active');
    return data.data!;
  },

  getById: async (id: string) => {
    const { data } = await api.get<ApiResponse<Promo>>(`/promos/${id}`);
    return data.data!;
  },

  create: async (payload: CreatePromoPayload) => {
    const { data } = await api.post<ApiResponse<Promo>>('/promos', payload);
    return data.data!;
  },

  update: async (id: string, payload: Partial<CreatePromoPayload>) => {
    const { data } = await api.put<ApiResponse<Promo>>(`/promos/${id}`, payload);
    return data.data!;
  },

  delete: async (id: string) => {
    await api.delete(`/promos/${id}`);
  },

  validate: async (payload: ValidatePromoPayload): Promise<PromoValidationResult | null> => {
    const { data } = await api.post<ApiResponse<PromoValidationResult | null>>('/promos/validate', payload);
    return data.data ?? null;
  },

  validateForKasir: async (promoId: string, items: ValidatePromoPayload['items']): Promise<PromoValidationResult> => {
    const { data } = await api.post<ApiResponse<PromoValidationResult>>(`/promos/${promoId}/validate-kasir`, { items });
    return data.data!;
  },
};
