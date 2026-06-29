import { asyncHandler } from '@/utils/asyncHandler';
import { sendSuccess } from '@/utils/response';
import { promoService } from '@/services/promo.service';
import { createPromoSchema, updatePromoSchema, validatePromoSchema } from '@/validators/promo.validator';
import prisma from '@/config/prisma';
import { AppError } from '@/utils/AppError';

export const promoController = {
  getAll: asyncHandler(async (_req, res) => {
    const promos = await promoService.getAll();
    sendSuccess(res, 'Daftar promo', promos);
  }),

  getActive: asyncHandler(async (_req, res) => {
    const promos = await promoService.getActive();
    sendSuccess(res, 'Promo aktif', promos);
  }),

  getById: asyncHandler(async (req, res) => {
    const promo = await promoService.getById(req.params['id'] as string);
    sendSuccess(res, 'Detail promo', promo);
  }),

  create: asyncHandler(async (req, res) => {
    const dto = createPromoSchema.parse(req.body);
    const promo = await promoService.create(dto);
    sendSuccess(res, 'Promo berhasil dibuat', promo, 201);
  }),

  update: asyncHandler(async (req, res) => {
    const dto = updatePromoSchema.parse(req.body);
    const promo = await promoService.update(req.params['id'] as string, dto);
    sendSuccess(res, 'Promo berhasil diperbarui', promo);
  }),

  delete: asyncHandler(async (req, res) => {
    await promoService.delete(req.params['id'] as string);
    sendSuccess(res, 'Promo berhasil dihapus');
  }),

  // Customer: validate a code or get best auto-apply promo
  validate: asyncHandler(async (req, res) => {
    const dto = validatePromoSchema.parse(req.body);
    const userId = req.user!.userId;

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { name: true, phone: true } });
    if (!user) throw new AppError('User tidak ditemukan', 404);

    const result = await promoService.validate(dto, user.name, user.phone);
    sendSuccess(res, result ? 'Promo berlaku' : 'Tidak ada promo yang berlaku', result ?? null);
  }),

  // Kasir: validate promo by ID for manual orders (no per-customer check, no phone needed)
  validateForKasir: asyncHandler(async (req, res) => {
    const dto = validatePromoSchema.parse(req.body);
    const promoId = req.params['id'] as string;

    const result = await promoService.validateById(promoId, dto.items, true);
    sendSuccess(res, 'Promo berlaku', result);
  }),
};
