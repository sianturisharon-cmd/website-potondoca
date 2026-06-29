import { Response } from 'express';
import { AuthRequest } from '@/types';
import { categoryService } from '@/services/category.service';
import { sendSuccess } from '@/utils/response';
import { asyncHandler } from '@/utils/asyncHandler';

export const categoryController = {
  getAll: asyncHandler(async (_req: AuthRequest, res: Response) => {
    const data = await categoryService.getAll();
    sendSuccess(res, 'Berhasil mengambil data kategori', data);
  }),

  getById: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await categoryService.getById(req.params['id'] as string);
    sendSuccess(res, 'Berhasil mengambil kategori', data);
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await categoryService.create(req.body);
    sendSuccess(res, 'Kategori berhasil dibuat', data, 201);
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await categoryService.update(req.params['id'] as string, req.body);
    sendSuccess(res, 'Kategori berhasil diperbarui', data);
  }),

  delete: asyncHandler(async (req: AuthRequest, res: Response) => {
    await categoryService.delete(req.params['id'] as string);
    sendSuccess(res, 'Kategori berhasil dihapus');
  }),
};
