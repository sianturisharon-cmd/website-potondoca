import prisma from '@/config/prisma';
import type { Prisma } from '@prisma/client';

const promoInclude = {
  category: { select: { id: true, name: true } },
  menu: { select: { id: true, name: true } },
} satisfies Prisma.PromoInclude;

export type PromoWithDetails = Prisma.PromoGetPayload<{ include: typeof promoInclude }>;

export const promoRepository = {
  findAll: (includeInactive = false) =>
    prisma.promo.findMany({
      where: includeInactive ? undefined : { isActive: true },
      include: promoInclude,
      orderBy: { createdAt: 'desc' },
    }),

  findActive: () => {
    const now = new Date();
    return prisma.promo.findMany({
      where: { isActive: true, startDate: { lte: now }, endDate: { gte: now } },
      include: promoInclude,
      orderBy: { createdAt: 'desc' },
    });
  },

  findAutoActive: () => {
    const now = new Date();
    return prisma.promo.findMany({
      where: { isActive: true, code: null, startDate: { lte: now }, endDate: { gte: now } },
      include: promoInclude,
    });
  },

  findById: (id: string) =>
    prisma.promo.findUnique({ where: { id }, include: promoInclude }),

  findByCode: (code: string) => {
    const now = new Date();
    return prisma.promo.findFirst({
      where: { code: code.toUpperCase(), isActive: true, startDate: { lte: now }, endDate: { gte: now } },
      include: promoInclude,
    });
  },

  create: (data: Prisma.PromoUncheckedCreateInput) =>
    prisma.promo.create({ data, include: promoInclude }),

  update: (id: string, data: Prisma.PromoUncheckedUpdateInput) =>
    prisma.promo.update({ where: { id }, data, include: promoInclude }),

  delete: (id: string) => prisma.promo.delete({ where: { id } }),

  incrementUsage: (id: string) =>
    prisma.promo.update({ where: { id }, data: { usageCount: { increment: 1 } } }),

  countUserUsage: (promoId: string, userPhone: string) =>
    prisma.promoUsage.count({ where: { promoId, userPhone } }),

  createUsage: (data: { promoId: string; orderId: string; userPhone: string; discountAmount: number }) =>
    prisma.promoUsage.create({ data }),
};
