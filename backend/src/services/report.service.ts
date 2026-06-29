import { reportRepository } from '@/repositories/report.repository';
import { AppError } from '@/utils/AppError';

type Period = 'harian' | 'mingguan' | 'bulanan' | 'custom';

const getDateRange = (period: Period, startDate?: string, endDate?: string) => {
  const now = new Date();

  if (period === 'custom') {
    if (!startDate || !endDate) throw new AppError('startDate dan endDate wajib diisi untuk periode custom');
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);
    return { start, end };
  }

  const start = new Date(now);
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);

  if (period === 'harian') {
    start.setHours(0, 0, 0, 0);
  } else if (period === 'mingguan') {
    const day = now.getDay();
    start.setDate(now.getDate() - day);
    start.setHours(0, 0, 0, 0);
  } else if (period === 'bulanan') {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
  }

  return { start, end };
};

export const reportService = {
  getDashboard: async () => {
    return reportRepository.getDashboardStats();
  },

  getSales: async (query: { startDate?: string; endDate?: string; period?: string }) => {
    const period = (query.period ?? 'custom') as Period;
    const { start, end } = getDateRange(period, query.startDate, query.endDate);
    return reportRepository.getSalesByRange(start, end);
  },

  getSummary: async (query: { period?: string; startDate?: string; endDate?: string }) => {
    const period = (query.period ?? 'harian') as Period;
    const { start, end } = getDateRange(period, query.startDate, query.endDate);
    const [summary, daily, byStatus] = await Promise.all([
      reportRepository.getSalesSummary(start, end),
      reportRepository.getDailyRevenue(start, end),
      reportRepository.getOrderCountByStatus(start, end),
    ]);
    return { period, startDate: start, endDate: end, ...summary, dailyRevenue: daily, ordersByStatus: byStatus };
  },
};
