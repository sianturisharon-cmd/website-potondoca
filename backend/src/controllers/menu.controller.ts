import { Response } from 'express';
import { AuthRequest } from '@/types';
import { menuService } from '@/services/menu.service';
import { sendSuccess, sendError } from '@/utils/response';
import { asyncHandler } from '@/utils/asyncHandler';

export const menuController = {
  getAll: asyncHandler(async (req: AuthRequest, res: Response) => {
    const { categoryId, search, isAvailable } = req.query as Record<string, string>;
    const data = await menuService.getAll({ categoryId, search, isAvailable });
    sendSuccess(res, 'Berhasil mengambil data menu', data);
  }),

  getById: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await menuService.getById(req.params['id'] as string);
    sendSuccess(res, 'Berhasil mengambil menu', data);
  }),

  create: asyncHandler(async (req: AuthRequest, res: Response) => {
    const basePrice = Number(req.body.basePrice);
    if (!req.body.name?.trim()) { sendError(res, 'Nama menu wajib diisi', 400); return; }
    if (!req.body.categoryId) { sendError(res, 'Kategori wajib dipilih', 400); return; }
    if (isNaN(basePrice) || basePrice <= 0) { sendError(res, 'Harga harus lebih dari 0', 400); return; }

    let variants = [];
    if (req.body.variants) {
      try {
        variants = JSON.parse(req.body.variants as string);
      } catch {
        sendError(res, 'Format varian tidak valid', 400);
        return;
      }
    }

    const body = { ...req.body, basePrice, isAvailable: req.body.isAvailable !== 'false', variants };
    const data = await menuService.create(body);
    sendSuccess(res, 'Menu berhasil dibuat', data, 201);
  }),

  update: asyncHandler(async (req: AuthRequest, res: Response) => {
    const body = {
      ...req.body,
      ...(req.body.basePrice !== undefined ? { basePrice: Number(req.body.basePrice) } : {}),
    };
    const data = await menuService.update(req.params['id'] as string, body);
    sendSuccess(res, 'Menu berhasil diperbarui', data);
  }),

  upsertVariants: asyncHandler(async (req: AuthRequest, res: Response) => {
    const data = await menuService.upsertVariants(req.params['id'] as string, req.body);
    sendSuccess(res, 'Varian berhasil diperbarui', data);
  }),

  delete: asyncHandler(async (req: AuthRequest, res: Response) => {
    const id = req.params['id'] as string;
    await menuService.getById(id);

    const hasOrders = await menuService.hasOrderItems(id);
    if (hasOrders) {
      sendError(res, 'Menu tidak dapat dihapus karena sudah ada dalam pesanan. Nonaktifkan saja.', 400);
      return;
    }

    await menuService.delete(id);
    sendSuccess(res, 'Menu berhasil dihapus');
  }),
};
