import { categoryRepository } from '@/repositories/category.repository';
import { AppError } from '@/utils/AppError';
import type { CreateCategoryDto, UpdateCategoryDto } from '@/validators/category.validator';

export const categoryService = {
  getAll: () => categoryRepository.findAll(),

  getById: async (id: string) => {
    const category = await categoryRepository.findById(id);
    if (!category) throw new AppError('Kategori tidak ditemukan', 404);
    return category;
  },

  create: async (data: CreateCategoryDto) => {
    const existing = await categoryRepository.findByName(data.name);
    if (existing) throw new AppError('Nama kategori sudah digunakan');
    return categoryRepository.create(data);
  },

  update: async (id: string, data: UpdateCategoryDto) => {
    await categoryService.getById(id);
    const existing = await categoryRepository.findByName(data.name);
    if (existing && existing.id !== id) throw new AppError('Nama kategori sudah digunakan');
    return categoryRepository.update(id, data);
  },

  delete: async (id: string) => {
    await categoryService.getById(id);
    const menuCount = await categoryRepository.countMenus(id);
    if (menuCount > 0) throw new AppError(`Tidak bisa hapus, kategori memiliki ${menuCount} menu`);
    return categoryRepository.delete(id);
  },
};
