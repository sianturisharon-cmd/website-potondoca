import bcrypt from 'bcryptjs';
import { accountRepository } from '@/repositories/account.repository';
import { AppError } from '@/utils/AppError';
import { getPaginationParams, buildPaginatedResult } from '@/utils/pagination';
import type { CreateKasirDto, UpdateKasirDto } from '@/validators/account.validator';
import type { PaginationQuery } from '@/types';

export const accountService = {
  getAll: async (query: PaginationQuery) => {
    const { page, limit } = getPaginationParams(query);
    const [data, total] = await Promise.all([
      accountRepository.findAll(query),
      accountRepository.count(query.search),
    ]);
    return buildPaginatedResult(data, total, page, limit);
  },

  getById: async (id: string) => {
    const account = await accountRepository.findById(id);
    if (!account) throw new AppError('Akun tidak ditemukan', 404);
    return account;
  },

  create: async (dto: CreateKasirDto) => {
    const [byUsername, byPhone] = await Promise.all([
      accountRepository.findByUsername(dto.username),
      accountRepository.findByPhone(dto.phone),
    ]);
    if (byUsername) throw new AppError('Username sudah digunakan');
    if (byPhone) throw new AppError('Nomor WA sudah terdaftar');

    const hashed = await bcrypt.hash(dto.password, 10);
    return accountRepository.create({ ...dto, password: hashed });
  },

  update: async (id: string, dto: UpdateKasirDto) => {
    await accountService.getById(id);

    if (dto.username) {
      const existing = await accountRepository.findByUsername(dto.username);
      if (existing && existing.id !== id) throw new AppError('Username sudah digunakan');
    }
    if (dto.phone) {
      const existing = await accountRepository.findByPhone(dto.phone);
      if (existing && existing.id !== id) throw new AppError('Nomor WA sudah terdaftar');
    }

    const updateData: Parameters<typeof accountRepository.update>[1] = {
      name: dto.name,
      phone: dto.phone,
      username: dto.username,
      isActive: dto.isActive,
    };

    if (dto.password) {
      updateData.password = await bcrypt.hash(dto.password, 10);
    }

    return accountRepository.update(id, updateData);
  },

  delete: async (id: string) => {
    await accountService.getById(id);
    return accountRepository.delete(id);
  },
};
