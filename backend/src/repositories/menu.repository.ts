import prisma from '@/config/prisma';
import type { CreateMenuDto, UpdateMenuDto } from '@/validators/menu.validator';

const menuSelect = {
  id: true,
  categoryId: true,
  name: true,
  description: true,
  image: true,
  basePrice: true,
  isAvailable: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true } },
  variants: {
    where: { isActive: true },
    select: { id: true, name: true, price: true, isActive: true },
    orderBy: { name: 'asc' as const },
  },
} as const;

export const menuRepository = {
  findAll: (categoryId?: string, search?: string, isAvailable?: boolean) =>
    prisma.menu.findMany({
      where: {
        ...(categoryId ? { categoryId } : {}),
        ...(typeof isAvailable === 'boolean' ? { isAvailable } : {}),
        ...(search ? { name: { contains: search } } : {}),
      },
      select: menuSelect,
      orderBy: { name: 'asc' },
    }),

  findById: (id: string) =>
    prisma.menu.findUnique({ where: { id }, select: menuSelect }),

  create: (data: Omit<CreateMenuDto, 'variants'>) =>
    prisma.menu.create({ data, select: menuSelect }),

  update: (id: string, data: UpdateMenuDto) =>
    prisma.menu.update({ where: { id }, data, select: menuSelect }),

  countOrderItems: (id: string) =>
    prisma.orderItem.count({ where: { menuId: id } }),

  delete: (id: string) =>
    prisma.menu.delete({ where: { id } }),

  upsertVariants: async (
    menuId: string,
    variants: Array<{ name: string; price: number; isActive: boolean }>
  ) => {
    await prisma.menuVariant.deleteMany({ where: { menuId } });
    return prisma.menuVariant.createMany({
      data: variants.map((v) => ({ ...v, menuId })),
    });
  },

  deleteVariant: (variantId: string) =>
    prisma.menuVariant.delete({ where: { id: variantId } }),
};
