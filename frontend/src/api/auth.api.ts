import api from '@/lib/axios';
import type { ApiResponse, User } from '@/types';

export interface StaffLoginPayload {
  username: string;
  password: string;
}

export interface CustomerRequestOtpPayload {
  phone: string;
}

export interface CustomerVerifyOtpPayload {
  phone: string;
  otp: string;
  name?: string;
}

export interface ForgotPasswordPayload {
  username: string;
}

export interface ResetPasswordPayload {
  username: string;
  otp: string;
  newPassword: string;
}

export interface AuthResult {
  accessToken: string;
  user: User;
}

export const authApi = {
  staffLogin: (payload: StaffLoginPayload) =>
    api.post<ApiResponse<AuthResult>>('/auth/login', payload).then((r) => r.data),

  customerRequestOtp: (payload: CustomerRequestOtpPayload) =>
    api
      .post<ApiResponse<{ isNewUser: boolean }>>('/auth/customer/request-otp', payload)
      .then((r) => r.data),

  customerVerifyOtp: (payload: CustomerVerifyOtpPayload) =>
    api
      .post<ApiResponse<AuthResult>>('/auth/customer/verify-otp', payload)
      .then((r) => r.data),

  forgotPassword: (payload: ForgotPasswordPayload) =>
    api.post<ApiResponse<null>>('/auth/forgot-password', payload).then((r) => r.data),

  resetPassword: (payload: ResetPasswordPayload) =>
    api.post<ApiResponse<null>>('/auth/reset-password', payload).then((r) => r.data),

  refresh: () =>
    api.post<ApiResponse<{ accessToken: string }>>('/auth/refresh').then((r) => r.data),

  logout: () => api.post<ApiResponse<null>>('/auth/logout').then((r) => r.data),

  me: () => api.get<ApiResponse<User>>('/auth/me').then((r) => r.data),
};
