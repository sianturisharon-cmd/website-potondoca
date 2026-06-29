import prisma from '@/config/prisma';
import { orderRepository } from '@/repositories/order.repository';
import { tableRepository } from '@/repositories/table.repository';
import { promoService } from '@/services/promo.service';
import { AppError } from '@/utils/AppError';
import { broadcast, broadcastAll } from '@/websocket/index';
import type { CreateOrderDto, CreateManualOrderDto, UpdateOrderStatusDto } from '@/validators/order.validator';

type OrderStatus = 'MENUNGGU' | 'DITERIMA' | 'DIPROSES' | 'SIAP' | 'SELESAI' | 'DIBATALKAN';
type OrderType = 'APP' | 'MANUAL';

type OrderItemInput = {
  menuId: string;
  variantId?: string;
  quantity: number;
  price: number;
  notes?: string;
};

const resolveItems = async (
  rawItems: Array<{ menuId: string; variantId?: string; quantity: number; notes?: string }>
): Promise<{ items: OrderItemInput[]; total: number }> => {
  let total = 0;
  const items: OrderItemInput[] = [];

  for (const item of rawItems) {
    const menu = await prisma.menu.findUnique({
      where: { id: item.menuId },
      include: { variants: true },
    });
    if (!menu) throw new AppError(`Menu tidak ditemukan: ${item.menuId}`, 404);
    if (!menu.isAvailable) throw new AppError(`Menu ${menu.name} tidak tersedia`);

    let price = Number(menu.basePrice);

    if (item.variantId) {
      const variant = menu.variants.find((v: { id: string; isActive: boolean; price: unknown }) => v.id === item.variantId);
      if (!variant) throw new AppError(`Varian tidak ditemukan untuk menu ${menu.name}`, 404);
      if (!variant.isActive) throw new AppError(`Varian tidak tersedia`);
      price = Number(variant.price);
    }

    total += price * item.quantity;
    items.push({ menuId: item.menuId, variantId: item.variantId, quantity: item.quantity, price, notes: item.notes });
  }

  return { items, total };
};

const releaseTableIfIdle = async (tableId: string) => {
  const active = await prisma.order.count({
    where: { tableId, status: { in: ['MENUNGGU', 'DITERIMA', 'DIPROSES', 'SIAP'] } },
  });
  if (active === 0) {
    await tableRepository.updateStatus(tableId, 'TERSEDIA');
    broadcastAll('TABLE_STATUS_UPDATED', { tableId, status: 'TERSEDIA' });
  }
};

export const orderService = {
  getAll: (filters: { status?: string; type?: string; date?: string }) =>
    orderRepository.findAll({
      status: filters.status as OrderStatus | undefined,
      type: filters.type as OrderType | undefined,
      date: filters.date,
    }),

  getById: async (id: string) => {
    const order = await orderRepository.findById(id);
    if (!order) throw new AppError('Pesanan tidak ditemukan', 404);
    return order;
  },

  getMyOrders: (userId: string) => orderRepository.findByUserId(userId),

  createByCustomer: async (userId: string, customerName: string, userPhone: string, dto: CreateOrderDto) => {
    if (dto.tableId) {
      const table = await tableRepository.findById(dto.tableId);
      if (!table) throw new AppError('Meja tidak ditemukan', 404);
      if (table.status === 'TERISI') throw new AppError('Meja sedang terisi, pilih meja lain', 400);
    }

    const { items, total } = await resolveItems(dto.items);

    // Validate promo before creating order
    let promoId: string | undefined;
    let discountAmount = 0;

    if (dto.promoCode !== undefined) {
      // Explicit code (or empty string = auto-apply)
      const promoItems = items.map((i) => ({
        menuId: i.menuId,
        categoryId: '', // resolved below
        price: i.price,
        quantity: i.quantity,
      }));

      // Enrich with categoryId for scope checks
      for (const pi of promoItems) {
        const menu = await prisma.menu.findUnique({ where: { id: pi.menuId }, select: { categoryId: true } });
        if (menu) pi.categoryId = menu.categoryId;
      }

      const code = dto.promoCode.trim() || undefined;
      const result = await promoService.validate({ code, items: promoItems }, customerName, userPhone).catch(() => null);
      if (result) {
        promoId = result.promoId;
        discountAmount = result.discountAmount;
      } else if (code) {
        throw new AppError('Kode promo tidak valid atau tidak berlaku', 400);
      }
    } else {
      // Auto-apply even without explicit promoCode field
      const promoItems = await Promise.all(
        items.map(async (i) => {
          const menu = await prisma.menu.findUnique({ where: { id: i.menuId }, select: { categoryId: true } });
          return { menuId: i.menuId, categoryId: menu?.categoryId ?? '', price: i.price, quantity: i.quantity };
        }),
      );
      const result = await promoService.validate({ items: promoItems }, customerName, userPhone).catch(() => null);
      if (result) {
        promoId = result.promoId;
        discountAmount = result.discountAmount;
      }
    }

    const order = await orderRepository.create({
      userId,
      customerName,
      tableId: dto.tableId,
      type: 'APP',
      notes: dto.notes,
      items,
      totalAmount: total,
      discountAmount,
    });

    if (promoId) {
      await promoService.applyToOrder(promoId, order.id, userPhone, discountAmount);
    }

    if (dto.tableId) {
      await tableRepository.updateStatus(dto.tableId, 'TERISI');
      broadcastAll('TABLE_STATUS_UPDATED', { tableId: dto.tableId, status: 'TERISI' });
    }
    broadcastAll('ORDER_CREATED', { order });
    return order;
  },

  createManual: async (dto: CreateManualOrderDto) => {
    if (dto.tableId) {
      const table = await tableRepository.findById(dto.tableId);
      if (!table) throw new AppError('Meja tidak ditemukan', 404);
    }

    const { items, total } = await resolveItems(dto.items);

    let discountAmount = 0;

    if (dto.promoId) {
      const promoItems = await Promise.all(
        items.map(async (i) => {
          const menu = await prisma.menu.findUnique({ where: { id: i.menuId }, select: { categoryId: true } });
          return { menuId: i.menuId, categoryId: menu?.categoryId ?? '', price: i.price, quantity: i.quantity };
        }),
      );
      const result = await promoService.validateById(dto.promoId, promoItems, true);
      discountAmount = result.discountAmount;
    }

    const order = await orderRepository.create({
      customerName: dto.customerName,
      tableId: dto.tableId || undefined,
      type: 'MANUAL',
      notes: dto.notes,
      items,
      totalAmount: total,
      discountAmount,
    });

    if (dto.promoId) {
      await promoService.applyToOrder(dto.promoId, order.id, 'KASIR', discountAmount);
    }

    if (dto.tableId) {
      await tableRepository.updateStatus(dto.tableId, 'TERISI');
      broadcastAll('TABLE_STATUS_UPDATED', { tableId: dto.tableId, status: 'TERISI' });
    }
    broadcastAll('ORDER_CREATED', { order });
    return order;
  },

  updateStatus: async (id: string, dto: UpdateOrderStatusDto) => {
    const order = await orderService.getById(id);

    const validTransitions: Record<string, string[]> = {
      MENUNGGU: ['DITERIMA', 'DIBATALKAN'],
      DITERIMA: ['SIAP', 'DIBATALKAN'],
      DIPROSES: ['SIAP'],  // legacy — kept for existing orders
      SIAP: ['SELESAI'],
      SELESAI: [],
      DIBATALKAN: [],
    };

    if (!validTransitions[order.status]?.includes(dto.status)) {
      throw new AppError(`Tidak bisa mengubah status dari ${order.status} ke ${dto.status}`);
    }

    const updated = await orderRepository.updateStatus(id, dto.status as OrderStatus);

    if ((dto.status === 'SELESAI' || dto.status === 'DIBATALKAN') && order.tableId) {
      await releaseTableIfIdle(order.tableId);
    }

    broadcast('kasir', 'ORDER_STATUS_UPDATED', { orderId: id, status: dto.status });
    if (order.userId) {
      broadcast(`customer-${order.userId}`, 'ORDER_STATUS_UPDATED', { orderId: id, status: dto.status });
    }

    return updated;
  },
};
