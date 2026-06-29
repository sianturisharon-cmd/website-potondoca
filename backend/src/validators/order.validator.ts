import { z } from 'zod';

const orderItemSchema = z.object({
  menuId: z.string().min(1, 'Menu wajib dipilih'),
  variantId: z.string().optional(),
  quantity: z.number().int().positive('Jumlah harus lebih dari 0'),
  notes: z.string().max(200).optional(),
});

export const createOrderSchema = z.object({
  tableId: z.string().optional(),
  notes: z.string().max(500).optional(),
  promoCode: z.string().max(30).optional(),
  items: z.array(orderItemSchema).min(1, 'Pesanan harus memiliki minimal 1 item'),
});

export const createManualOrderSchema = z.object({
  customerName: z.string().min(1, 'Nama customer wajib diisi').max(100),
  tableId: z.string().optional(),
  notes: z.string().max(500).optional(),
  promoId: z.string().optional(),
  items: z.array(orderItemSchema).min(1, 'Pesanan harus memiliki minimal 1 item'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(['DITERIMA', 'DIPROSES', 'SIAP', 'SELESAI', 'DIBATALKAN']),
});

export type CreateOrderDto = z.infer<typeof createOrderSchema>;
export type CreateManualOrderDto = z.infer<typeof createManualOrderSchema>;
export type UpdateOrderStatusDto = z.infer<typeof updateOrderStatusSchema>;
