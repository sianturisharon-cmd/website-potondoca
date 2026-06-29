import prisma from '@/config/prisma';
import type { CreateTableDto } from '@/validators/table.validator';

type TableStatus = 'TERSEDIA' | 'TERISI';

export const tableRepository = {
  findAll: () =>
    prisma.table.findMany({ orderBy: { number: 'asc' } }),

  findById: (id: string) =>
    prisma.table.findUnique({ where: { id } }),

  findByNumber: (number: number) =>
    prisma.table.findUnique({ where: { number } }),

  create: (data: CreateTableDto) =>
    prisma.table.create({ data }),

  updateStatus: (id: string, status: TableStatus) =>
    prisma.table.update({ where: { id }, data: { status } }),

  delete: (id: string) =>
    prisma.table.delete({ where: { id } }),
};
