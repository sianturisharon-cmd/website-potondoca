import { z } from 'zod';

export const createTableSchema = z.object({
  number: z.number().int().positive('Nomor meja harus bilangan positif'),
});

export const updateTableStatusSchema = z.object({
  status: z.enum(['TERSEDIA', 'TERISI']),
});

export type CreateTableDto = z.infer<typeof createTableSchema>;
export type UpdateTableStatusDto = z.infer<typeof updateTableStatusSchema>;
