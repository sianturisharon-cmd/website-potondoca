import { Response } from 'express';
import { AuthRequest } from '@/types';
import { accountService } from '@/services/account.service';
import { sendSuccess } from '@/utils/response';
import { asyncHandler } from '@/utils/asyncHandler';
import type { PaginationQuery } from '@/types';

export const accountController = {
  getAll: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await accountService.getAll(req.query as PaginationQuery);
    sendSuccess(res, 'Berhasil mengambil data akun', data);
  }),

  getById: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await accountService.getById(req.params['id'] as string);
    sendSuccess(res, 'Berhasil mengambil akun', data);
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await accountService.create(req.body);
    sendSuccess(res, 'Akun kasir berhasil dibuat', data, 201);
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await accountService.update(req.params['id'] as string, req.body);
    sendSuccess(res, 'Akun berhasil diperbarui', data);
  }),

  delete: asyncHandler(async (req: AuthRequest, res: Response) => {
    await accountService.delete(req.params['id'] as string);
    sendSuccess(res, 'Akun berhasil dihapus');
  }),
};
