import { z } from 'zod';

export const staffLoginSchema = z.object({
  username: z.string().min(1, 'Username wajib diisi'),
  password: z.string().min(1, 'Password wajib diisi'),
});

export const customerRequestOtpSchema = z.object({
  phone: z
    .string()
    .min(10, 'Nomor WA tidak valid')
    .regex(/^(08|\+628|628)\d{8,11}$/, 'Format nomor WA tidak valid'),
});

export const customerVerifyOtpSchema = z.object({
  phone: z.string().min(10),
  otp: z.string().length(6, 'OTP harus 6 digit'),
  name: z.string().min(1, 'Nama wajib diisi').optional(),
});

export const forgotPasswordSchema = z.object({
  username: z.string().min(1, 'Username wajib diisi'),
});

export const resetPasswordSchema = z.object({
  username: z.string().min(1),
  otp: z.string().length(6, 'OTP harus 6 digit'),
  newPassword: z.string().min(6, 'Password minimal 6 karakter'),
});

export type StaffLoginDto = z.infer<typeof staffLoginSchema>;
export type CustomerRequestOtpDto = z.infer<typeof customerRequestOtpSchema>;
export type CustomerVerifyOtpDto = z.infer<typeof customerVerifyOtpSchema>;
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;
