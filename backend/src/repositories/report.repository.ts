import prisma from '@/config/prisma';

export const reportRepository = {
  getDashboardStats: async () => {
    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    const [todayOrders, pendingOrders, lowStockCount] = await Promise.all([
      prisma.order.findMany({
        where: { status: 'SELESAI', createdAt: { gte: startOfDay, lte: endOfDay } },
        include: { items: { include: { menu: { select: { name: true } } } } },
      }),
      prisma.order.count({ where: { status: 'MENUNGGU' } }),
      prisma.stock.count({ where: { status: { in: ['MENIPIS', 'HABIS'] } } }),
    ]);

    const todayRevenue = todayOrders.reduce((s, o) => s + Number(o.totalAmount), 0);

    const menuMap = new Map<string, { name: string; quantity: number }>();
    for (const order of todayOrders) {
      for (const item of order.items) {
        const existing = menuMap.get(item.menuId);
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          menuMap.set(item.menuId, { name: item.menu.name, quantity: item.quantity });
        }
      }
    }

    const topMenus = [...menuMap.entries()]
      .map(([id, d]) => ({ id, name: d.name, totalSold: d.quantity }))
      .sort((a, b) => b.totalSold - a.totalSold)
      .slice(0, 5);

    return { todayRevenue, todayOrders: todayOrders.length, pendingOrders, lowStockCount, topMenus };
  },

  getSalesByRange: async (startDate: Date, endDate: Date) => {
    const orders = await prisma.order.findMany({
      where: { status: 'SELESAI', createdAt: { gte: startDate, lte: endDate } },
      include: { items: { include: { menu: { select: { name: true } } } } },
    });

    const dailyMap = new Map<string, { revenue: number; orders: number }>();
    const menuMap = new Map<string, { name: string; totalSold: number; totalRevenue: number }>();

    for (const order of orders) {
      const day = order.createdAt.toISOString().split('T')[0] as string;
      const amount = Number(order.totalAmount);
      const existing = dailyMap.get(day);
      if (existing) {
        existing.revenue += amount;
        existing.orders += 1;
      } else {
        dailyMap.set(day, { revenue: amount, orders: 1 });
      }

      for (const item of order.items) {
        const itemRevenue = Number(item.price) * item.quantity;
        const existingMenu = menuMap.get(item.menuId);
        if (existingMenu) {
          existingMenu.totalSold += item.quantity;
          existingMenu.totalRevenue += itemRevenue;
        } else {
          menuMap.set(item.menuId, {
            name: item.menu.name,
            totalSold: item.quantity,
            totalRevenue: itemRevenue,
          });
        }
      }
    }

    const totalRevenue = orders.reduce((s, o) => s + Number(o.totalAmount), 0);
    const totalOrders = orders.length;

    const daily = [...dailyMap.entries()]
      .map(([date, d]) => ({ date, revenue: d.revenue, orders: d.orders }))
      .sort((a, b) => a.date.localeCompare(b.date));

    const topMenus = [...menuMap.entries()]
      .map(([id, d]) => ({ id, name: d.name, totalSold: d.totalSold, totalRevenue: d.totalRevenue }))
      .sort((a, b) => b.totalSold - a.totalSold)
      .slice(0, 10);

    return {
      summary: {
        totalRevenue,
        totalOrders,
        averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      },
      daily,
      topMenus,
    };
  },

  getSalesSummary: async (startDate: Date, endDate: Date) => {
    const orders = await prisma.order.findMany({
      where: {
        status: 'SELESAI',
        createdAt: { gte: startDate, lte: endDate },
      },
      include: { items: { include: { menu: true, variant: true } } },
    });

    const totalRevenue = orders.reduce((sum: number, o: { totalAmount: unknown }) => sum + Number(o.totalAmount), 0);
    const totalOrders = orders.length;

    const menuCountMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const order of orders) {
      for (const item of order.items) {
        const key = item.menuId;
        const existing = menuCountMap.get(key);
        const revenue = Number(item.price) * item.quantity;
        if (existing) {
          existing.quantity += item.quantity;
          existing.revenue += revenue;
        } else {
          menuCountMap.set(key, { name: item.menu.name, quantity: item.quantity, revenue });
        }
      }
    }

    const topMenus = [...menuCountMap.entries()]
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 10);

    return { totalRevenue, totalOrders, topMenus };
  },

  getDailyRevenue: async (startDate: Date, endDate: Date) => {
    const orders = await prisma.order.findMany({
      where: {
        status: 'SELESAI',
        createdAt: { gte: startDate, lte: endDate },
      },
      select: { totalAmount: true, createdAt: true },
    });

    const dailyMap = new Map<string, number>();
    for (const order of orders) {
      const day = order.createdAt.toISOString().split('T')[0] as string;
      dailyMap.set(day, (dailyMap.get(day) ?? 0) + Number(order.totalAmount));
    }

    return [...dailyMap.entries()]
      .map(([date, revenue]) => ({ date, revenue }))
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  getOrderCountByStatus: async (startDate: Date, endDate: Date) => {
    const statuses = ['MENUNGGU', 'DITERIMA', 'DIPROSES', 'SIAP', 'SELESAI', 'DIBATALKAN'] as const;
    const results = await Promise.all(
      statuses.map(async (status) => ({
        status,
        count: await prisma.order.count({
          where: { status, createdAt: { gte: startDate, lte: endDate } },
        }),
      }))
    );
    return results;
  },
};
