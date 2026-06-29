import { tableRepository } from '@/repositories/table.repository';
import { AppError } from '@/utils/AppError';
import type { CreateTableDto, UpdateTableStatusDto } from '@/validators/table.validator';

export const tableService = {
  getAll: () => tableRepository.findAll(),

  getById: async (id: string) => {
    const table = await tableRepository.findById(id);
    if (!table) throw new AppError('Meja tidak ditemukan', 404);
    return table;
  },

  create: async (data: CreateTableDto) => {
    const existing = await tableRepository.findByNumber(data.number);
    if (existing) throw new AppError(`Meja nomor ${data.number} sudah ada`);
    return tableRepository.create(data);
  },

  updateStatus: async (id: string, data: UpdateTableStatusDto) => {
    await tableService.getById(id);
    return tableRepository.updateStatus(id, data.status);
  },

  delete: async (id: string) => {
    await tableService.getById(id);
    return tableRepository.delete(id);
  },
};
