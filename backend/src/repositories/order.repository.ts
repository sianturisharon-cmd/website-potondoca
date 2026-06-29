import prisma from '@/config/prisma';

type OrderStatus = 'MENUNGGU' | 'DITERIMA' | 'DIPROSES' | 'SIAP' | 'SELESAI' | 'DIBATALKAN';
type OrderType = 'APP' | 'MANUAL';

const orderInclude = {
  table: { select: { id: true, number: true } },
  items: {
    include: {
      menu: { select: { id: true, name: true, image: true } },
      variant: { select: { id: true, name: true } },
    },
  },
  payment: true,
  promoUsage: {
    include: {
      promo: { select: { id: true, name: true, type: true, value: true } },
    },
  },
} as const;

export const orderRepository = {
  findAll: (filters: { status?: OrderStatus; type?: OrderType; userId?: string; date?: string }) => {
    const where: Record<string, unknown> = {};
    if (filters.status) where['status'] = filters.status;
    if (filters.type) where['type'] = filters.type;
    if (filters.userId) where['userId'] = filters.userId;
    if (filters.date) {
      const start = new Date(filters.date);
      start.setHours(0, 0, 0, 0);
      const end = new Date(filters.date);
      end.setHours(23, 59, 59, 999);
      where['createdAt'] = { gte: start, lte: end };
    }
    return prisma.order.findMany({
      where,
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    });
  },

  findById: (id: string) =>
    prisma.order.findUnique({ where: { id }, include: orderInclude }),

  findByUserId: (userId: string) =>
    prisma.order.findMany({
      where: { userId },
      include: orderInclude,
      orderBy: { createdAt: 'desc' },
    }),

  create: async (data: {
    userId?: string;
    customerName: string;
    tableId?: string;
    type: OrderType;
    notes?: string;
    items: Array<{ menuId: string; variantId?: string; quantity: number; price: number; notes?: string }>;
    totalAmount: number;
    discountAmount?: number;
  }) => {
    const { items, ...orderData } = data;
    return prisma.order.create({
      data: {
        ...orderData,
        discountAmount: orderData.discountAmount ?? 0,
        items: { create: items },
      },
      include: orderInclude,
    });
  },

  updateStatus: (id: string, status: OrderStatus) =>
    prisma.order.update({ where: { id }, data: { status }, include: orderInclude }),

  countByStatus: (status: OrderStatus) =>
    prisma.order.count({ where: { status } }),
};
