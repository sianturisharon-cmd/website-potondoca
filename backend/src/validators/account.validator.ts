import { z } from 'zod';

export const createKasirSchema = z.object({
  name: z.string().min(1, 'Nama wajib diisi').max(100),
  phone: z
    .string()
    .min(10, 'Nomor WA tidak valid')
    .regex(/^(08|\+628|628)\d{8,11}$/, 'Format nomor WA tidak valid'),
  username: z
    .string()
    .min(3, 'Username minimal 3 karakter')
    .max(30, 'Username maksimal 30 karakter')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username hanya boleh huruf, angka, dan underscore'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
});

export const updateKasirSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  phone: z
    .string()
    .min(10)
    .regex(/^(08|\+628|628)\d{8,11}$/)
    .optional(),
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_]+$/)
    .optional(),
  password: z.string().min(6).optional(),
  isActive: z.boolean().optional(),
});

export type CreateKasirDto = z.infer<typeof createKasirSchema>;
export type UpdateKasirDto = z.infer<typeof updateKasirSchema>;
