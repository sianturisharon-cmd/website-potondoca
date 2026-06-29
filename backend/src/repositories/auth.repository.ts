import prisma from '@/config/prisma';

export const authRepository = {
  findByUsername: (username: string) =>
    prisma.user.findUnique({ where: { username } }),

  findByPhone: (phone: string) =>
    prisma.user.findUnique({ where: { phone } }),

  findById: (id: string) =>
    prisma.user.findUnique({ where: { id } }),

  saveOtp: (id: string, otp: string, expiresAt: Date) =>
    prisma.user.update({
      where: { id },
      data: { otp, otpExpiresAt: expiresAt },
    }),

  clearOtp: (id: string) =>
    prisma.user.update({
      where: { id },
      data: { otp: null, otpExpiresAt: null },
    }),

  saveRefreshToken: (id: string, refreshToken: string) =>
    prisma.user.update({ where: { id }, data: { refreshToken } }),

  clearRefreshToken: (id: string) =>
    prisma.user.update({ where: { id }, data: { refreshToken: null } }),

  createCustomer: (data: { name: string; phone: string }) =>
    prisma.user.create({ data: { ...data, role: 'CUSTOMER' } }),

  updatePassword: (id: string, password: string) =>
    prisma.user.update({ where: { id }, data: { password } }),
};
