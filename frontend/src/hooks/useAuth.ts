import { useMutation } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { authApi } from '@/api/auth.api';
import { useAuthStore } from '@/stores/auth.store';
import type {
  StaffLoginPayload,
  CustomerRequestOtpPayload,
  CustomerVerifyOtpPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
} from '@/api/auth.api';

const getRedirectPath = (role: string) => {
  if (role === 'OWNER') return '/owner/dashboard';
  if (role === 'KASIR') return '/kasir/orders';
  return '/menu';
};

export const useStaffLogin = () => {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (payload: StaffLoginPayload) => authApi.staffLogin(payload),
    onSuccess: (res) => {
      if (res.data) {
        setAuth(res.data.user, res.data.accessToken);
        navigate({ to: getRedirectPath(res.data.user.role) });
      }
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err.response?.data?.message ?? 'Login gagal');
    },
  });
};

export const useCustomerRequestOtp = () =>
  useMutation({
    mutationFn: (payload: CustomerRequestOtpPayload) => authApi.customerRequestOtp(payload),
    onSuccess: () => {
      toast.success('OTP terkirim ke WhatsApp kamu');
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err.response?.data?.message ?? 'Gagal mengirim OTP');
    },
  });

export const useCustomerVerifyOtp = () => {
  const { setAuth } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: (payload: CustomerVerifyOtpPayload) => authApi.customerVerifyOtp(payload),
    onSuccess: (res) => {
      if (res.data) {
        setAuth(res.data.user, res.data.accessToken);
        navigate({ to: '/menu' });
      }
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err.response?.data?.message ?? 'OTP tidak valid');
    },
  });
};

export const useForgotPassword = () =>
  useMutation({
    mutationFn: (payload: ForgotPasswordPayload) => authApi.forgotPassword(payload),
    onSuccess: () => {
      toast.success('OTP reset password telah dikirim ke WhatsApp');
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err.response?.data?.message ?? 'Username tidak ditemukan');
    },
  });

export const useResetPassword = () =>
  useMutation({
    mutationFn: (payload: ResetPasswordPayload) => authApi.resetPassword(payload),
    onSuccess: () => {
      toast.success('Password berhasil direset, silakan login');
    },
    onError: (err: { response?: { data?: { message?: string } } }) => {
      toast.error(err.response?.data?.message ?? 'Gagal reset password');
    },
  });

export const useLogout = () => {
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => authApi.logout(),
    onSettled: () => {
      logout();
      navigate({ to: '/login' });
    },
  });
};
