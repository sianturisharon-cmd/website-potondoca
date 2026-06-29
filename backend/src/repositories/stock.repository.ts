import prisma from '@/config/prisma';
import type { CreateIngredientDto, UpdateIngredientDto } from '@/validators/stock.validator';

export const stockRepository = {
  findAllIngredients: (search?: string) =>
    prisma.ingredient.findMany({
      where: search ? { name: { contains: search } } : undefined,
      include: { stock: true },
      orderBy: { name: 'asc' },
    }),

  findIngredientById: (id: string) =>
    prisma.ingredient.findUnique({ where: { id }, include: { stock: true } }),

  findIngredientByName: (name: string) =>
    prisma.ingredient.findUnique({ where: { name } }),

  createIngredient: async (dto: CreateIngredientDto) => {
    const ingredient = await prisma.ingredient.create({
      data: { name: dto.name, unit: dto.unit },
    });

    const stockStatus =
      dto.initialQuantity <= dto.minQuantity && dto.initialQuantity > 0
        ? 'MENIPIS'
        : dto.initialQuantity === 0
        ? 'HABIS'
        : 'TERSEDIA';

    const stock = await prisma.stock.create({
      data: {
        ingredientId: ingredient.id,
        quantity: dto.initialQuantity,
        minQuantity: dto.minQuantity,
        status: stockStatus,
      },
    });

    if (dto.initialQuantity > 0) {
      await prisma.stockLog.create({
        data: {
          stockId: stock.id,
          type: 'MASUK',
          quantity: dto.initialQuantity,
          note: 'Stok awal',
        },
      });
    }

    return prisma.ingredient.findUnique({ where: { id: ingredient.id }, include: { stock: true } });
  },

  updateIngredient: (id: string, data: UpdateIngredientDto) =>
    prisma.ingredient.update({ where: { id }, data, include: { stock: true } }),

  deleteIngredient: (id: string) =>
    prisma.ingredient.delete({ where: { id } }),

  findStockByIngredient: (ingredientId: string) =>
    prisma.stock.findUnique({ where: { ingredientId }, include: { ingredient: true, logs: { orderBy: { createdAt: 'desc' }, take: 20 } } }),

  adjustStock: async (
    ingredientId: string,
    type: 'MASUK' | 'KELUAR',
    quantity: number,
    note?: string
  ) => {
    const stock = await prisma.stock.findUnique({ where: { ingredientId } });
    if (!stock) throw new Error('Stok tidak ditemukan');

    const newQty =
      type === 'MASUK' ? Number(stock.quantity) + quantity : Number(stock.quantity) - quantity;

    if (newQty < 0) throw new Error('Stok tidak cukup');

    const status =
      newQty === 0 ? 'HABIS' : newQty <= Number(stock.minQuantity) ? 'MENIPIS' : 'TERSEDIA';

    const updated = await prisma.stock.update({
      where: { id: stock.id },
      data: { quantity: newQty, status },
      include: { ingredient: true },
    });

    await prisma.stockLog.create({
      data: { stockId: stock.id, type, quantity, note },
    });

    return updated;
  },

  getLowStocks: () =>
    prisma.stock.findMany({
      where: { status: { in: ['MENIPIS', 'HABIS'] } },
      include: { ingredient: true },
      orderBy: { status: 'asc' },
    }),
};
