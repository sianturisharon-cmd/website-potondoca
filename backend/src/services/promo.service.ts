import { promoRepository, type PromoWithDetails } from '@/repositories/promo.repository';
import { AppError } from '@/utils/AppError';
import type { CreatePromoDto, UpdatePromoDto, ValidatePromoDto } from '@/validators/promo.validator';

type PromoItem = ValidatePromoDto['items'][number];

function calcDiscount(promo: PromoWithDetails, items: PromoItem[]): number {
  let applicableAmount = 0;

  if (promo.scope === 'CATEGORY' && promo.categoryId) {
    applicableAmount = items
      .filter((i) => i.categoryId === promo.categoryId)
      .reduce((s, i) => s + i.price * i.quantity, 0);
  } else if (promo.scope === 'MENU' && promo.menuId) {
    applicableAmount = items
      .filter((i) => i.menuId === promo.menuId)
      .reduce((s, i) => s + i.price * i.quantity, 0);
  } else {
    applicableAmount = items.reduce((s, i) => s + i.price * i.quantity, 0);
  }

  if (applicableAmount === 0) return 0;

  let discount = 0;
  if (promo.type === 'PERCENTAGE') {
    discount = applicableAmount * (Number(promo.value) / 100);
    if (promo.maxDiscount) discount = Math.min(discount, Number(promo.maxDiscount));
  } else {
    discount = Math.min(Number(promo.value), applicableAmount);
  }

  return Math.round(discount);
}

async function checkConditions(
  promo: PromoWithDetails,
  customerName: string,
  userPhone: string,
  items: PromoItem[],
  skipPerCustomerCheck = false,
): Promise<{ valid: true; discountAmount: number } | { valid: false; reason: string }> {
  const now = new Date();
  const totalAmount = items.reduce((s, i) => s + i.price * i.quantity, 0);

  if (now < promo.startDate || now > promo.endDate) {
    return { valid: false, reason: 'Promo sudah tidak berlaku' };
  }

  if (promo.dayOfWeek) {
    const allowed = promo.dayOfWeek.split(',').map(Number);
    if (!allowed.includes(now.getDay())) {
      return { valid: false, reason: 'Promo tidak berlaku di hari ini' };
    }
  }

  if (promo.timeStart && promo.timeEnd) {
    const hh = now.getHours().toString().padStart(2, '0');
    const mm = now.getMinutes().toString().padStart(2, '0');
    const cur = `${hh}:${mm}`;
    if (cur < promo.timeStart || cur > promo.timeEnd) {
      return { valid: false, reason: `Promo hanya berlaku pukul ${promo.timeStart}–${promo.timeEnd}` };
    }
  }

  if (promo.nameStartsWith) {
    const letters = promo.nameStartsWith.split(',').map((s) => s.trim().toLowerCase());
    const nameLower = customerName.trim().toLowerCase();
    if (!letters.some((l) => nameLower.startsWith(l))) {
      return { valid: false, reason: `Promo hanya untuk nama berawalan ${promo.nameStartsWith.toUpperCase()}` };
    }
  }

  if (promo.minOrder && totalAmount < Number(promo.minOrder)) {
    return { valid: false, reason: `Minimum order Rp ${Number(promo.minOrder).toLocaleString('id-ID')}` };
  }

  if (promo.usageLimit !== null && promo.usageCount >= (promo.usageLimit ?? Infinity)) {
    return { valid: false, reason: 'Kuota promo sudah habis' };
  }

  if (!skipPerCustomerCheck && promo.perCustomerLimit) {
    const used = await promoRepository.countUserUsage(promo.id, userPhone);
    if (used >= promo.perCustomerLimit) {
      return { valid: false, reason: 'Kamu sudah mencapai batas penggunaan promo ini' };
    }
  }

  const discountAmount = calcDiscount(promo, items);
  if (discountAmount === 0 && (promo.scope === 'CATEGORY' || promo.scope === 'MENU')) {
    return { valid: false, reason: 'Item dalam pesanan tidak termasuk cakupan promo ini' };
  }

  return { valid: true, discountAmount };
}

function buildResult(promo: PromoWithDetails, discountAmount: number) {
  return {
    promoId: promo.id,
    promoName: promo.name,
    discountAmount,
    type: promo.type as string,
    value: Number(promo.value),
  };
}

export const promoService = {
  getAll: () => promoRepository.findAll(true),

  getActive: () => promoRepository.findActive(),

  getById: async (id: string) => {
    const promo = await promoRepository.findById(id);
    if (!promo) throw new AppError('Promo tidak ditemukan', 404);
    return promo;
  },

  create: (dto: CreatePromoDto) =>
    promoRepository.create({
      name: dto.name,
      description: dto.description,
      code: dto.code ? dto.code.toUpperCase() : undefined,
      type: dto.type,
      value: dto.value,
      minOrder: dto.minOrder,
      maxDiscount: dto.maxDiscount,
      scope: dto.scope,
      categoryId: dto.categoryId,
      menuId: dto.menuId,
      nameStartsWith: dto.nameStartsWith,
      dayOfWeek: dto.dayOfWeek,
      timeStart: dto.timeStart,
      timeEnd: dto.timeEnd,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
      usageLimit: dto.usageLimit,
      perCustomerLimit: dto.perCustomerLimit,
      isActive: dto.isActive,
    }),

  update: async (id: string, dto: UpdatePromoDto) => {
    await promoService.getById(id);
    return promoRepository.update(id, {
      ...dto,
      code: dto.code ? dto.code.toUpperCase() : dto.code,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
    });
  },

  delete: async (id: string) => {
    await promoService.getById(id);
    return promoRepository.delete(id);
  },

  // Customer: validate code or auto-find best promo
  validate: async (dto: ValidatePromoDto, customerName: string, userPhone: string) => {
    if (dto.code) {
      const promo = await promoRepository.findByCode(dto.code);
      if (!promo) throw new AppError('Kode promo tidak ditemukan atau tidak aktif', 404);

      const result = await checkConditions(promo, customerName, userPhone, dto.items);
      if (!result.valid) throw new AppError(result.reason, 400);

      return buildResult(promo, result.discountAmount);
    }

    // Auto-apply: find best promo among promos without code
    const autoPromos = await promoRepository.findAutoActive();
    let best: ReturnType<typeof buildResult> | null = null;

    for (const promo of autoPromos) {
      const result = await checkConditions(promo, customerName, userPhone, dto.items);
      if (result.valid && result.discountAmount > (best?.discountAmount ?? 0)) {
        best = buildResult(promo, result.discountAmount);
      }
    }

    return best;
  },

  // Kasir: validate by promo ID (skip per-customer limit)
  validateById: async (promoId: string, items: PromoItem[], skipPerCustomerCheck = true) => {
    const promo = await promoRepository.findById(promoId);
    if (!promo || !promo.isActive) throw new AppError('Promo tidak ditemukan atau tidak aktif', 404);

    const result = await checkConditions(promo, '', '', items, skipPerCustomerCheck);
    if (!result.valid) throw new AppError(result.reason, 400);

    return buildResult(promo, result.discountAmount);
  },

  // Record promo usage after order is created (validation already done before order creation)
  applyToOrder: async (
    promoId: string,
    orderId: string,
    userPhone: string,
    discountAmount: number,
  ) => {
    await promoRepository.incrementUsage(promoId);
    await promoRepository.createUsage({ promoId, orderId, userPhone, discountAmount });
  },
};
