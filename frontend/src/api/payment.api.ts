import api from '@/lib/axios';
import type { ApiResponse } from '@/types';

export interface SnapTokenResponse {
  snapToken: string;
  clientKey: string;
  qrisUrl: string | null;
  qrisExpiry: string | null;
}

export interface CheckStatusResponse {
  paymentStatus: string;
  midtransStatus?: string;
}

export interface QrisInfoResponse {
  qrisUrl: string | null;
  expiryTime: string | null;
  transactionStatus: string | null;
}

export const paymentApi = {
  getSnapToken: (orderId: string) =>
    api.post<ApiResponse<SnapTokenResponse>>(`/payments/orders/${orderId}/snap-token`).then((r) => r.data),

  checkStatus: (orderId: string) =>
    api.get<ApiResponse<CheckStatusResponse>>(`/payments/orders/${orderId}/check-status`).then((r) => r.data),

  syncStatus: (orderId: string) =>
    api.post<ApiResponse<CheckStatusResponse>>(`/payments/orders/${orderId}/sync`).then((r) => r.data),

  getQrisInfo: (orderId: string) =>
    api.get<ApiResponse<QrisInfoResponse>>(`/payments/orders/${orderId}/qris-info`).then((r) => r.data),
};
