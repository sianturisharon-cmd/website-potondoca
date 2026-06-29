import { z } from 'zod';

const promoBaseSchema = z.object({
  name: z.string().min(1, 'Nama promo wajib diisi').max(100),
  description: z.string().max(500).optional(),
  code: z.string().min(3, 'Kode minimal 3 karakter').max(30).optional(),
  type: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
  value: z.number().positive('Nilai diskon harus lebih dari 0'),
  minOrder: z.number().nonnegative().optional(),
  maxDiscount: z.number().positive().optional(),
  scope: z.enum(['ALL', 'CATEGORY', 'MENU']).default('ALL'),
  categoryId: z.string().optional(),
  menuId: z.string().optional(),
  nameStartsWith: z.string().max(100).optional(),
  dayOfWeek: z.string().optional(),
  timeStart: z.string().regex(/^\d{2}:\d{2}$/, 'Format jam: HH:MM').optional(),
  timeEnd: z.string().regex(/^\d{2}:\d{2}$/, 'Format jam: HH:MM').optional(),
  startDate: z.string().datetime({ offset: true }),
  endDate: z.string().datetime({ offset: true }),
  usageLimit: z.number().int().positive().optional(),
  perCustomerLimit: z.number().int().positive().optional(),
  isActive: z.boolean().default(true),
});

export const createPromoSchema = promoBaseSchema
  .refine((d) => new Date(d.startDate) < new Date(d.endDate), {
    message: 'Tanggal mulai harus sebelum tanggal berakhir',
    path: ['endDate'],
  })
  .refine((d) => d.scope !== 'CATEGORY' || !!d.categoryId, {
    message: 'Pilih kategori untuk cakupan per kategori',
    path: ['categoryId'],
  })
  .refine((d) => d.scope !== 'MENU' || !!d.menuId, {
    message: 'Pilih menu untuk cakupan per menu',
    path: ['menuId'],
  })
  .refine((d) => d.type !== 'PERCENTAGE' || (Number(d.value) > 0 && Number(d.value) <= 100), {
    message: 'Persentase diskon harus antara 1-100',
    path: ['value'],
  });

// Update schema uses the base (no refinements) and all fields optional
export const updatePromoSchema = promoBaseSchema.partial();

export const validatePromoSchema = z.object({
  code: z.string().optional(),
  items: z.array(z.object({
    menuId: z.string(),
    categoryId: z.string(),
    price: z.number().positive(),
    quantity: z.number().int().positive(),
  })).min(1, 'Keranjang tidak boleh kosong'),
});

export type CreatePromoDto = z.infer<typeof createPromoSchema>;
export type UpdatePromoDto = z.infer<typeof updatePromoSchema>;
export type ValidatePromoDto = z.infer<typeof validatePromoSchema>;
