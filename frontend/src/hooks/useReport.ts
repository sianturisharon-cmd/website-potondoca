import { useQuery } from '@tanstack/react-query';
import { reportApi } from '@/api/report.api';

export function useDashboard() {
  return useQuery({
    queryKey: ['reports', 'dashboard'],
    queryFn: () => reportApi.getDashboard(),
    select: (res) => res.data,
    staleTime: 60_000,
  });
}

export function useSalesReport(params: { startDate: string; endDate: string }) {
  return useQuery({
    queryKey: ['reports', 'sales', params],
    queryFn: () => reportApi.getSales(params),
    select: (res) => res.data ?? null,
    enabled: !!params.startDate && !!params.endDate,
  });
}
