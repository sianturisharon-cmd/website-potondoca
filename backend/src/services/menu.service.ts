import { menuRepository } from '@/repositories/menu.repository';
import { categoryRepository } from '@/repositories/category.repository';
import { AppError } from '@/utils/AppError';
import type { CreateMenuDto, UpdateMenuDto, UpsertVariantsDto } from '@/validators/menu.validator';

export const menuService = {
  getAll: (query: { categoryId?: string; search?: string; isAvailable?: string }) => {
    const isAvailable =
      query.isAvailable === 'true' ? true : query.isAvailable === 'false' ? false : undefined;
    return menuRepository.findAll(query.categoryId, query.search, isAvailable);
  },

  getById: async (id: string) => {
    const menu = await menuRepository.findById(id);
    if (!menu) throw new AppError('Menu tidak ditemukan', 404);
    return menu;
  },

  create: async (dto: CreateMenuDto) => {
    const category = await categoryRepository.findById(dto.categoryId);
    if (!category) throw new AppError('Kategori tidak ditemukan', 404);

    const { variants, ...menuData } = dto;
    const menu = await menuRepository.create(menuData);

    if (variants && variants.length > 0) {
      await menuRepository.upsertVariants(menu.id, variants);
    }

    return menuRepository.findById(menu.id);
  },

  update: async (id: string, dto: UpdateMenuDto) => {
    await menuService.getById(id);
    if (dto.categoryId) {
      const category = await categoryRepository.findById(dto.categoryId);
      if (!category) throw new AppError('Kategori tidak ditemukan', 404);
    }
    return menuRepository.update(id, dto);
  },

  upsertVariants: async (menuId: string, dto: UpsertVariantsDto) => {
    await menuService.getById(menuId);
    await menuRepository.upsertVariants(menuId, dto.variants);
    return menuRepository.findById(menuId);
  },

  hasOrderItems: (id: string) => menuRepository.countOrderItems(id).then((n) => n > 0),

  delete: async (id: string) => {
    await menuService.getById(id);
    return menuRepository.delete(id);
  },
};
