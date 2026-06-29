import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { useSalesReport } from '@/hooks/useReport';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency, formatDateOnly } from '@/lib/utils';
import { BarChart2, TrendingUp, ShoppingBag, CalendarDays, Trophy } from 'lucide-react';

const chartConfig = {
  revenue: {
    label: 'Omset',
    color: '#C68A3A',
  },
} satisfies ChartConfig;

export function ReportsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const firstDayOfMonth = today.slice(0, 8) + '01';

  const [startDate, setStartDate] = useState(firstDayOfMonth);
  const [endDate, setEndDate] = useState(today);

  const { data, isLoading } = useSalesReport({ startDate, endDate });

  const summary = data?.summary ?? { totalRevenue: 0, totalOrders: 0, averageOrderValue: 0 };
  const daily = data?.daily ?? [];
  const topMenus = data?.topMenus ?? [];

  return (
    <div className="space-y-6 overflow-y-auto h-full">
      <PageHeader
        title="Laporan Penjualan"
        description="Analisis omset dan pesanan berdasarkan periode"
      />

      {/* Date Range */}
      <div className="flex flex-wrap items-end gap-4 p-4 rounded-xl border bg-muted/20">
        <CalendarDays className="h-5 w-5 text-muted-foreground mb-2 shrink-0" />
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Dari Tanggal</Label>
          <Input
            type="date"
            value={startDate}
            max={endDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-44 bg-background"
          />
        </div>
        <span className="text-muted-foreground mb-2">–</span>
        <div className="space-y-1.5">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Sampai Tanggal</Label>
          <Input
            type="date"
            value={endDate}
            min={startDate}
            max={today}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-44 bg-background"
          />
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground font-medium">Total Omset</p>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100">
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? <Skeleton className="h-7 w-32" /> : (
              <p className="text-2xl font-bold tracking-tight">{formatCurrency(summary.totalRevenue)}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground font-medium">Total Pesanan</p>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
                <ShoppingBag className="h-4 w-4 text-blue-600" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? <Skeleton className="h-7 w-20" /> : (
              <p className="text-2xl font-bold tracking-tight">
                {summary.totalOrders}{' '}
                <span className="text-sm font-normal text-muted-foreground">pesanan</span>
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground font-medium">Rata-rata / Pesanan</p>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-100">
                <BarChart2 className="h-4 w-4 text-purple-600" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {isLoading ? <Skeleton className="h-7 w-28" /> : (
              <p className="text-2xl font-bold tracking-tight">{formatCurrency(summary.averageOrderValue)}</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bar Chart */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Grafik Omset Harian</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-end gap-2 h-52">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="flex-1 rounded-t-sm" style={{ height: `${30 + (i * 7) % 70}%` }} />
              ))}
            </div>
          ) : daily.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-52 text-center">
              <BarChart2 className="h-10 w-10 text-muted-foreground/40 mb-2" />
              <p className="text-sm text-muted-foreground">Tidak ada data pada periode ini</p>
            </div>
          ) : (
            <ChartContainer config={chartConfig} className="h-52 w-full">
              <BarChart data={daily} margin={{ top: 4, right: 4, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#C68A3A" stopOpacity={1} />
                    <stop offset="100%" stopColor="#C68A3A" stopOpacity={0.45} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  tickFormatter={(v: string) =>
                    new Date(v + 'T00:00:00').toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                    })
                  }
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  width={60}
                  tickFormatter={(v: number) =>
                    v >= 1_000_000
                      ? `${(v / 1_000_000).toFixed(0)}jt`
                      : v >= 1_000
                      ? `${(v / 1_000).toFixed(0)}rb`
                      : String(v)
                  }
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      formatter={(value) => formatCurrency(Number(value))}
                      labelFormatter={(label) =>
                        new Date(String(label) + 'T00:00:00').toLocaleDateString('id-ID', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                        })
                      }
                    />
                  }
                />
                <Bar dataKey="revenue" fill="url(#revenueGradient)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Top Menus */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100">
            <Trophy className="h-4 w-4 text-amber-600" />
          </div>
          <CardTitle className="text-base font-semibold">Menu Terlaris</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-6 w-6 rounded-full" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-4 w-24" />
                </div>
              ))}
            </div>
          ) : topMenus.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">Tidak ada data menu</p>
          ) : (
            <div className="space-y-3">
              {topMenus.map((m, i) => {
                const maxSold = topMenus[0]?.totalSold ?? 1;
                const pct = (m.totalSold / maxSold) * 100;
                const rankColors = ['text-amber-500', 'text-slate-400', 'text-orange-400'];
                return (
                  <div key={m.id} className="flex items-center gap-3">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        i < 3 ? rankColors[i] : 'text-muted-foreground'
                      }`}
                    >
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium truncate">{m.name}</p>
                        <div className="text-right shrink-0">
                          <span className="text-sm font-semibold">{m.totalSold}</span>
                          <span className="text-xs text-muted-foreground ml-1">terjual</span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full rounded-full bg-amber-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">{formatCurrency(m.totalRevenue)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Daily Detail Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Rincian Per Hari</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} className="flex justify-between items-center py-3">
                  <div className="space-y-1">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-5 w-24" />
                </div>
              ))}
            </div>
          ) : daily.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm font-medium">Tidak ada data</p>
              <p className="text-xs text-muted-foreground mt-1">Tidak ada pesanan pada periode ini</p>
            </div>
          ) : (
            <div className="divide-y">
              {daily.map((d) => {
                const pct = summary.totalRevenue > 0 ? (d.revenue / summary.totalRevenue) * 100 : 0;
                return (
                  <div key={d.date} className="flex items-center justify-between py-3 gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{formatDateOnly(d.date)}</p>
                      <p className="text-xs text-muted-foreground">{d.orders} pesanan</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="hidden sm:flex h-1.5 w-24 rounded-full bg-muted overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-sm font-semibold w-28 text-right">{formatCurrency(d.revenue)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
