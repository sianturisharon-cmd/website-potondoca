import { Response } from 'express';
import { AuthRequest } from '@/types';
import { tableService } from '@/services/table.service';
import { sendSuccess } from '@/utils/response';
import { asyncHandler } from '@/utils/asyncHandler';

export const tableController = {
  getAll: asyncHandler(async (_req: AuthRequest, res: Response) => {
    const data = await tableService.getAll();
    sendSuccess(res, 'Berhasil mengambil data meja', data);
  }),

  getById: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await tableService.getById(req.params['id'] as string);
    sendSuccess(res, 'Berhasil mengambil meja', data);
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await tableService.create(req.body);
    sendSuccess(res, 'Meja berhasil ditambahkan', data, 201);
  }),

  updateStatus: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await tableService.updateStatus(req.params['id'] as string, req.body);
    sendSuccess(res, 'Status meja berhasil diperbarui', data);
  }),

  delete: asyncHandler(async (req: AuthRequest, res: Response) => {
    await tableService.delete(req.params['id'] as string);
    sendSuccess(res, 'Meja berhasil dihapus');
  }),
};
