import { Response } from 'express';
import { AuthRequest } from '@/types';
import { authService } from '@/services/auth.service';
import { sendSuccess, sendError } from '@/utils/response';
import { asyncHandler } from '@/utils/asyncHandler';

export const authController = {
  staffLogin: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await authService.staffLogin(req.body);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    sendSuccess(res, 'Login berhasil', { accessToken: result.accessToken, user: result.user });
  }),

  customerRequestOtp: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await authService.customerRequestOtp(req.body);
    sendSuccess(res, result.message, { isNewUser: result.isNewUser });
  }),

  customerVerifyOtp: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await authService.customerVerifyOtp(req.body);
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
    sendSuccess(res, 'Login berhasil', { accessToken: result.accessToken, user: result.user });
  }),

  forgotPassword: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await authService.forgotPassword(req.body);
    sendSuccess(res, result.message);
  }),

  resetPassword: asyncHandler(async (req: AuthRequest, res: Response) => {
    const result = await authService.resetPassword(req.body);
    sendSuccess(res, result.message);
  }),

  refresh: asyncHandler(async (req: AuthRequest, res: Response) => {
    const token = req.cookies?.refreshToken as string | undefined;
    if (!token) {
      sendError(res, 'Refresh token tidak ditemukan', 401);
      return;
    }
    const result = await authService.refreshToken(token);
    sendSuccess(res, 'Token diperbarui', result);
  }),

  logout: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (req.user) await authService.logout(req.user.userId);
    res.clearCookie('refreshToken');
    sendSuccess(res, 'Berhasil logout');
  }),

  me: asyncHandler(async (req: AuthRequest, res: Response) => {
    sendSuccess(res, 'Data user', req.user);
  }),
};
