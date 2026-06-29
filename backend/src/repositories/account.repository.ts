import prisma from '@/config/prisma';
import type { CreateKasirDto } from '@/validators/account.validator';
import type { PaginationQuery } from '@/types';

export const accountRepository = {
  findAll: (query: PaginationQuery) => {
    const search = query.search ?? '';
    const where = {
      role: 'KASIR' as const,
      OR: search
        ? [
            { name: { contains: search } },
            { username: { contains: search } },
            { phone: { contains: search } },
          ]
        : undefined,
    };
    return prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        phone: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  count: (search?: string) => {
    const where = {
      role: 'KASIR' as const,
      OR: search
        ? [
            { name: { contains: search } },
            { username: { contains: search } },
            { phone: { contains: search } },
          ]
        : undefined,
    };
    return prisma.user.count({ where });
  },

  findById: (id: string) =>
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        phone: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

  findByUsername: (username: string) =>
    prisma.user.findUnique({ where: { username } }),

  findByPhone: (phone: string) =>
    prisma.user.findUnique({ where: { phone } }),

  create: (data: CreateKasirDto & { password: string }) =>
    prisma.user.create({
      data: { ...data, role: 'KASIR' },
      select: {
        id: true,
        name: true,
        phone: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

  update: (id: string, data: Partial<{ name: string; phone: string; username: string; password: string; isActive: boolean }>) =>
    prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        phone: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    }),

  delete: (id: string) =>
    prisma.user.delete({ where: { id } }),
};
