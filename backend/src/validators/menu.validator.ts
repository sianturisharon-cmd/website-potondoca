import { z } from 'zod';

export const menuVariantSchema = z.object({
  name: z.enum(['Regular', 'Large']),
  price: z.number().positive('Harga harus lebih dari 0'),
  isActive: z.boolean().default(true),
});

export const createMenuSchema = z.object({
  categoryId: z.string().min(1, 'Kategori wajib dipilih'),
  name: z.string().min(1, 'Nama menu wajib diisi').max(100),
  description: z.string().max(500).optional(),
  basePrice: z.number().positive('Harga harus lebih dari 0'),
  isAvailable: z.boolean().default(true),
  variants: z.array(menuVariantSchema).optional().default([]),
});

export const updateMenuSchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  basePrice: z.number().positive().optional(),
  isAvailable: z.boolean().optional(),
});

export const upsertVariantsSchema = z.object({
  variants: z
    .array(menuVariantSchema)
    .min(1, 'Minimal 1 varian')
    .max(2, 'Maksimal 2 varian (Regular & Large)'),
});

export type CreateMenuDto = z.infer<typeof createMenuSchema>;
export type UpdateMenuDto = z.infer<typeof updateMenuSchema>;
export type UpsertVariantsDto = z.infer<typeof upsertVariantsSchema>;
