import { z } from 'zod';

export const createIngredientSchema = z.object({
  name: z.string().min(1, 'Nama bahan wajib diisi').max(100),
  unit: z.string().min(1, 'Satuan wajib diisi').max(20),
  initialQuantity: z.number().min(0, 'Jumlah tidak boleh negatif').default(0),
  minQuantity: z.number().min(0, 'Jumlah minimum tidak boleh negatif').default(0),
});

export const updateIngredientSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  unit: z.string().min(1).max(20).optional(),
  minQuantity: z.number().min(0).optional(),
});

export const stockAdjustSchema = z.object({
  type: z.enum(['MASUK', 'KELUAR']),
  quantity: z.number().positive('Jumlah harus lebih dari 0'),
  note: z.string().max(200).optional(),
});

export type CreateIngredientDto = z.infer<typeof createIngredientSchema>;
export type UpdateIngredientDto = z.infer<typeof updateIngredientSchema>;
export type StockAdjustDto = z.infer<typeof stockAdjustSchema>;
