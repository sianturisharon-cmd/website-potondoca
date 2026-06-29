import bcrypt from 'bcryptjs';
import prisma from '@/config/prisma';
import { authRepository } from '@/repositories/auth.repository';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '@/utils/jwt';
import { generateOTP, getOTPExpiry, isOTPExpired } from '@/utils/otp';
import { sendWhatsAppOTP } from '@/utils/fonnte';
import { AppError } from '@/utils/AppError';
import { env } from '@/config/env';
import type {
  StaffLoginDto,
  CustomerRequestOtpDto,
  CustomerVerifyOtpDto,
  ForgotPasswordDto,
  ResetPasswordDto,
} from '@/validators/auth.validator';
import type { Role } from '@/types';

const buildTokens = async (userId: string, role: Role) => {
  const payload = { userId, role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);
  await authRepository.saveRefreshToken(userId, refreshToken);
  return { accessToken, refreshToken };
};

const omitSensitive = <T extends { password?: string | null; otp?: string | null; otpExpiresAt?: Date | null; refreshToken?: string | null }>(
  user: T
) => {
  const { password: _pw, otp: _otp, otpExpiresAt: _exp, refreshToken: _rt, ...safe } = user;
  return safe;
};

export const authService = {
  staffLogin: async (dto: StaffLoginDto) => {
    const user = await authRepository.findByUsername(dto.username);
    if (!user || !user.password) throw new AppError('Username atau password salah', 401);
    if (!user.isActive) throw new AppError('Akun tidak aktif', 403);
    if (user.role === 'CUSTOMER') throw new AppError('Akses ditolak', 403);

    const match = await bcrypt.compare(dto.password, user.password);
    if (!match) throw new AppError('Username atau password salah', 401);

    const { accessToken, refreshToken } = await buildTokens(user.id, user.role as Role);
    return { accessToken, refreshToken, user: omitSensitive(user) };
  },

  customerRequestOtp: async (dto: CustomerRequestOtpDto) => {
    const otp = generateOTP();
    const expiresAt = getOTPExpiry(env.OTP_EXPIRES_MINUTES);
    let user = await authRepository.findByPhone(dto.phone);

    if (!user) {
      user = await authRepository.createCustomer({ name: '', phone: dto.phone });
    }

    await authRepository.saveOtp(user.id, otp, expiresAt);
    await sendWhatsAppOTP(dto.phone, otp);
    return { message: 'OTP terkirim ke WhatsApp', isNewUser: !user.name };
  },

  customerVerifyOtp: async (dto: CustomerVerifyOtpDto) => {
    const user = await authRepository.findByPhone(dto.phone);
    if (!user) throw new AppError('Nomor WA tidak terdaftar', 404);
    if (!user.otp || !user.otpExpiresAt) throw new AppError('OTP belum diminta', 400);
    if (isOTPExpired(user.otpExpiresAt)) throw new AppError('OTP sudah kadaluarsa', 400);
    if (user.otp !== dto.otp) throw new AppError('OTP tidak valid', 400);
    if (!user.isActive) throw new AppError('Akun tidak aktif', 403);

    let finalUser = user;
    if (!user.name) {
      if (!dto.name) throw new AppError('Nama wajib diisi untuk pendaftaran baru', 400);
      finalUser = await prisma.user.update({
        where: { id: user.id },
        data: { name: dto.name },
      });
    }

    await authRepository.clearOtp(user.id);
    const { accessToken, refreshToken } = await buildTokens(user.id, 'CUSTOMER');
    return { accessToken, refreshToken, user: omitSensitive(finalUser) };
  },

  forgotPassword: async (dto: ForgotPasswordDto) => {
    const user = await authRepository.findByUsername(dto.username);
    if (!user || !user.phone) throw new AppError('Username tidak ditemukan', 404);
    if (!user.isActive) throw new AppError('Akun tidak aktif', 403);
    if (user.role === 'CUSTOMER') throw new AppError('Akses ditolak', 403);

    const otp = generateOTP();
    const expiresAt = getOTPExpiry(env.OTP_EXPIRES_MINUTES);
    await authRepository.saveOtp(user.id, otp, expiresAt);
    await sendWhatsAppOTP(user.phone, otp);
    return { message: 'OTP reset password terkirim ke WhatsApp' };
  },

  resetPassword: async (dto: ResetPasswordDto) => {
    const user = await authRepository.findByUsername(dto.username);
    if (!user) throw new AppError('Username tidak ditemukan', 404);
    if (!user.otp || !user.otpExpiresAt) throw new AppError('OTP belum diminta', 400);
    if (isOTPExpired(user.otpExpiresAt)) throw new AppError('OTP sudah kadaluarsa', 400);
    if (user.otp !== dto.otp) throw new AppError('OTP tidak valid', 400);

    const hashed = await bcrypt.hash(dto.newPassword, 10);
    await authRepository.updatePassword(user.id, hashed);
    await authRepository.clearOtp(user.id);
    return { message: 'Password berhasil direset' };
  },

  refreshToken: async (token: string) => {
    let payload: ReturnType<typeof verifyRefreshToken>;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw new AppError('Refresh token tidak valid', 401);
    }

    const user = await authRepository.findById(payload.userId);
    if (!user || user.refreshToken !== token) throw new AppError('Refresh token tidak valid', 401);
    if (!user.isActive) throw new AppError('Akun tidak aktif', 403);

    const accessToken = generateAccessToken({ userId: user.id, role: user.role as Role });
    return { accessToken };
  },

  logout: async (userId: string) => {
    await authRepository.clearRefreshToken(userId);
  },
};
