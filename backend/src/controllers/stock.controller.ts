import { Response } from 'express';
import { AuthRequest } from '@/types';
import { stockService } from '@/services/stock.service';
import { sendSuccess } from '@/utils/response';
import { asyncHandler } from '@/utils/asyncHandler';

export const stockController = {
  getAllIngredients: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { search } = req.query as { search?: string };
    const data = await stockService.getAllIngredients(search);
    sendSuccess(res, 'Berhasil mengambil data bahan', data);
  }),

  getIngredientById: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await stockService.getIngredientById(req.params['id'] as string);
    sendSuccess(res, 'Berhasil mengambil bahan', data);
  }),

  createIngredient: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await stockService.createIngredient(req.body);
    sendSuccess(res, 'Bahan berhasil ditambahkan', data, 201);
  }),

  updateIngredient: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await stockService.updateIngredient(req.params['id'] as string, req.body);
    sendSuccess(res, 'Bahan berhasil diperbarui', data);
  }),

  deleteIngredient: asyncHandler(async (req: AuthRequest, res: Response) => {
    await stockService.deleteIngredient(req.params['id'] as string);
    sendSuccess(res, 'Bahan berhasil dihapus');
  }),

  getStock: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await stockService.getStockByIngredient(req.params['id'] as string);
    sendSuccess(res, 'Berhasil mengambil data stok', data);
  }),

  adjustStock: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await stockService.adjustStock(req.params['id'] as string, req.body);
    sendSuccess(res, `Stok berhasil di${req.body.type === 'MASUK' ? 'tambah' : 'kurangi'}`, data);
  }),

  getLowStocks: asyncHandler(async (_req: AuthRequest, res: Response) => {
    const data = await stockService.getLowStocks();
    sendSuccess(res, 'Berhasil mengambil data stok menipis', data);
  }),
};
