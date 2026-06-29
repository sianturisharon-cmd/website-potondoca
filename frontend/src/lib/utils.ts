import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const formatCurrency = (amount: number): string => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount)
}

export const formatDate = (date: string): string => {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(date))
}

export const formatDateOnly = (date: string): string => {
  const [year, month, day] = date.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(
    new Date(year, month - 1, day)
  );
}

export const ORDER_STATUS_LABEL: Record<string, string> = {
  MENUNGGU: 'Menunggu',
  DITERIMA: 'Diterima',
  DIPROSES: 'Diproses',
  SIAP: 'Siap Diambil',
  SELESAI: 'Selesai',
  DIBATALKAN: 'Dibatalkan',
}

export const STOCK_STATUS_LABEL: Record<string, string> = {
  TERSEDIA: 'Tersedia',
  MENIPIS: 'Menipis',
  HABIS: 'Habis',
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  TUNAI: 'Tunai',
  TRANSFER: 'Transfer Bank',
  QRIS: 'QRIS',
}
