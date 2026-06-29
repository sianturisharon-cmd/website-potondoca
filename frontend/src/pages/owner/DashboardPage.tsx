import { useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useDashboard } from '@/hooks/useReport';
import { useAuthStore } from '@/stores/auth.store';
import { wsClient } from '@/lib/websocket';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils';
import { TrendingUp, ShoppingBag, Clock, AlertTriangle, Trophy } from 'lucide-react';

export function DashboardPage() {
  const { data, isLoading } = useDashboard();
  const qc = useQueryClient();
  const { accessToken } = useAuthStore();

  const onStockAlert = useCallback(
    (raw: unknown) => {
      const d = raw as { ingredientName: string; status: string };
      const label = d.status === 'HABIS' ? 'Stok habis' : 'Stok menipis';
      toast.warning(`${label}: ${d.ingredientName}`, { duration: 5000 });
      void qc.invalidateQueries({ queryKey: ['reports', 'dashboard'] });
    },
    [qc]
  );

  useEffect(() => {
    if (!accessToken) return;
    wsClient.connect('owner', accessToken);
    wsClient.on('STOCK_ALERT', onStockAlert);
    return () => {
      wsClient.off('STOCK_ALERT', onStockAlert);
    };
  }, [accessToken, onStockAlert]);

  return (
    <div className="space-y-8 overflow-y-auto h-full">
      <PageHeader
        title="Dashboard"
        description="Ringkasan operasional hari ini"
      />

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Omset Hari Ini"
          icon={TrendingUp}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-600"
          value={isLoading ? undefined : formatCurrency(data?.todayRevenue ?? 0)}
          isLoading={isLoading}
        />
        <StatCard
          title="Total Pesanan"
          icon={ShoppingBag}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
          value={isLoading ? undefined : String(data?.todayOrders ?? 0)}
          isLoading={isLoading}
          suffix=" pesanan"
        />
        <StatCard
          title="Pesanan Pending"
          icon={Clock}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
          value={isLoading ? undefined : String(data?.pendingOrders ?? 0)}
          isLoading={isLoading}
          suffix=" antrian"
          highlight={(data?.pendingOrders ?? 0) > 5}
        />
        <StatCard
          title="Stok Menipis"
          icon={AlertTriangle}
          iconBg={data?.lowStockCount ? 'bg-red-100' : 'bg-slate-100'}
          iconColor={data?.lowStockCount ? 'text-red-600' : 'text-slate-500'}
          value={isLoading ? undefined : String(data?.lowStockCount ?? 0)}
          isLoading={isLoading}
          suffix=" item"
          highlight={!!data?.lowStockCount}
        />
      </div>

      {/* Top Menus */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100">
            <Trophy className="h-4 w-4 text-amber-600" />
          </div>
          <CardTitle className="text-base">Menu Terlaris Hari Ini</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-6 w-6 rounded-full" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          ) : (data?.topMenus ?? []).length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-muted-foreground">Belum ada pesanan hari ini</p>
            </div>
          ) : (
            <ol className="space-y-3">
              {(data?.topMenus ?? []).map((m, i) => {
                const rankColors = ['text-amber-500', 'text-slate-400', 'text-orange-400'];
                return (
                  <li key={m.id} className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                      i < 3 ? `${rankColors[i]} bg-current/10` : 'text-muted-foreground'
                    }`}>
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{m.name}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-sm font-semibold text-muted-foreground">{m.totalSold}</span>
                      <span className="text-xs text-muted-foreground ml-1">terjual</span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  title,
  icon: Icon,
  iconBg,
  iconColor,
  value,
  suffix,
  isLoading,
  highlight,
}: {
  title: string;
  icon: React.ElementType;
  iconBg: string;
  iconColor: string;
  value?: string;
  suffix?: string;
  isLoading?: boolean;
  highlight?: boolean;
}) {
  return (
    <Card className={highlight ? 'border-red-200 bg-red-50/30' : ''}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <div className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${iconBg}`}>
            <Icon className={`h-4 w-4 ${iconColor}`} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <Skeleton className="h-8 w-28 mt-1" />
        ) : (
          <div className="flex items-baseline gap-1 mt-1">
            <p className={`text-2xl font-bold tracking-tight ${highlight ? 'text-red-600' : ''}`}>
              {value}
            </p>
            {suffix && (
              <span className="text-xs text-muted-foreground">{suffix}</span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
