import prisma from '@/config/prisma';
import type { CreateCategoryDto, UpdateCategoryDto } from '@/validators/category.validator';

export const categoryRepository = {
  findAll: () =>
    prisma.category.findMany({ orderBy: { name: 'asc' } }),

  findById: (id: string) =>
    prisma.category.findUnique({ where: { id } }),

  findByName: (name: string) =>
    prisma.category.findUnique({ where: { name } }),

  create: (data: CreateCategoryDto) =>
    prisma.category.create({ data }),

  update: (id: string, data: UpdateCategoryDto) =>
    prisma.category.update({ where: { id }, data }),

  delete: (id: string) =>
    prisma.category.delete({ where: { id } }),

  countMenus: (id: string) =>
    prisma.menu.count({ where: { categoryId: id } }),
};
