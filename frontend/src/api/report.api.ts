import api from '@/lib/axios';
import type { ApiResponse } from '@/types';

export interface DashboardStats {
  todayRevenue: number;
  todayOrders: number;
  pendingOrders: number;
  lowStockCount: number;
  topMenus: Array<{ id: string; name: string; totalSold: number }>;
}

export interface DailyData {
  date: string;
  revenue: number;
  orders: number;
}

export interface TopMenuSales {
  id: string;
  name: string;
  totalSold: number;
  totalRevenue: number;
}

export interface SalesReportData {
  summary: {
    totalRevenue: number;
    totalOrders: number;
    averageOrderValue: number;
  };
  daily: DailyData[];
  topMenus: TopMenuSales[];
}

export const reportApi = {
  getDashboard: () =>
    api.get<ApiResponse<DashboardStats>>('/reports/dashboard').then((r) => r.data),

  getSales: (params: { startDate: string; endDate: string }) =>
    api.get<ApiResponse<SalesReportData>>('/reports/sales', { params }).then((r) => r.data),
};
