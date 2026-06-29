import { stockRepository } from '@/repositories/stock.repository';
import { AppError } from '@/utils/AppError';
import { broadcastAll } from '@/websocket/index';
import type { CreateIngredientDto, UpdateIngredientDto, StockAdjustDto } from '@/validators/stock.validator';

export const stockService = {
  getAllIngredients: (search?: string) => stockRepository.findAllIngredients(search),

  getIngredientById: async (id: string) => {
    const ingredient = await stockRepository.findIngredientById(id);
    if (!ingredient) throw new AppError('Bahan tidak ditemukan', 404);
    return ingredient;
  },

  createIngredient: async (dto: CreateIngredientDto) => {
    const existing = await stockRepository.findIngredientByName(dto.name);
    if (existing) throw new AppError('Nama bahan sudah terdaftar');
    return stockRepository.createIngredient(dto);
  },

  updateIngredient: async (id: string, dto: UpdateIngredientDto) => {
    await stockService.getIngredientById(id);
    if (dto.name) {
      const existing = await stockRepository.findIngredientByName(dto.name);
      if (existing && existing.id !== id) throw new AppError('Nama bahan sudah digunakan');
    }
    return stockRepository.updateIngredient(id, dto);
  },

  deleteIngredient: async (id: string) => {
    await stockService.getIngredientById(id);
    return stockRepository.deleteIngredient(id);
  },

  getStockByIngredient: async (ingredientId: string) => {
    const stock = await stockRepository.findStockByIngredient(ingredientId);
    if (!stock) throw new AppError('Stok tidak ditemukan', 404);
    return stock;
  },

  adjustStock: async (ingredientId: string, dto: StockAdjustDto) => {
    await stockService.getIngredientById(ingredientId);
    try {
      const updated = await stockRepository.adjustStock(
        ingredientId,
        dto.type,
        dto.quantity,
        dto.note
      );

      if (updated.status === 'MENIPIS' || updated.status === 'HABIS') {
        broadcastAll('STOCK_ALERT', {
          ingredientId,
          ingredientName: updated.ingredient.name,
          status: updated.status,
          quantity: updated.quantity,
        });
      }

      return updated;
    } catch (err) {
      throw new AppError((err as Error).message);
    }
  },

  getLowStocks: () => stockRepository.getLowStocks(),
};
