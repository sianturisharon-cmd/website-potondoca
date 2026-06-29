import { Response } from 'express';
import prisma from '@/config/prisma';
import { AuthRequest } from '@/types';
import { orderService } from '@/services/order.service';
import { sendSuccess, sendError } from '@/utils/response';
import { asyncHandler } from '@/utils/asyncHandler';

export const orderController = {
  getAll: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { status, type, date } = req.query as Record<string, string>;
    const data = await orderService.getAll({ status, type, date });
    sendSuccess(res, 'Berhasil mengambil data pesanan', data);
  }),

  getById: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await orderService.getById(req.params['id'] as string);
    sendSuccess(res, 'Berhasil mengambil pesanan', data);
  }),

  getMyOrders: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      sendError(res, 'Unauthorized', 401);
      return;
    }
    const data = await orderService.getMyOrders(req.user.userId);
    sendSuccess(res, 'Berhasil mengambil riwayat pesanan', data);
  }),

  createByCustomer: asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!req.user) {
      sendError(res, 'Unauthorized', 401);
      return;
    }
    const user = await prisma.user.findUnique({ where: { id: req.user!.userId } });
    if (!user) {
      sendError(res, 'User tidak ditemukan', 404);
      return;
    }
    const data = await orderService.createByCustomer(req.user.userId, user.name, user.phone, req.body);
    sendSuccess(res, 'Pesanan berhasil dibuat', data, 201);
  }),

  createManual: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await orderService.createManual(req.body);
    sendSuccess(res, 'Pesanan manual berhasil dibuat', data, 201);
  }),

  updateStatus: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await orderService.updateStatus(req.params['id'] as string, req.body);
    sendSuccess(res, 'Status pesanan berhasil diperbarui', data);
  }),
};
