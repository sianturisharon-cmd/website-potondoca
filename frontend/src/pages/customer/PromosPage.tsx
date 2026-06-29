import { Badge } from '@/components/ui/badge';
import { useActivePromos } from '@/hooks/usePromo';
import { Tag, Clock, Receipt, Users, CalendarDays, Zap, Flame } from 'lucide-react';
import type { Promo } from '@/types';
import { cn } from '@/lib/utils';

const DAYS_SHORT = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatDiscountShort(promo: Promo): { value: string; unit: string } {
  if (promo.type === 'PERCENTAGE') return { value: `${promo.value}%`, unit: 'off' };
  const n = Number(promo.value);
  if (n >= 1_000_000) return { value: `${(n / 1_000_000).toFixed(0)}JT`, unit: 'off' };
  if (n >= 1_000) return { value: `${(n / 1_000).toFixed(0)}K`, unit: 'off' };
  return { value: `Rp${n}`, unit: 'off' };
}

function scopeLabel(promo: Promo) {
  if (promo.scope === 'CATEGORY') return promo.category?.name ?? 'Kategori';
  if (promo.scope === 'MENU') return promo.menu?.name ?? 'Menu';
  return 'Semua Menu';
}

function leftColor(promo: Promo) {
  if (promo.scope === 'CATEGORY') return 'bg-violet-600';
  if (promo.scope === 'MENU') return 'bg-blue-600';
  if (promo.code) return 'bg-sky-600';
  return 'bg-amber-600';
}

function quotaFillColor(promo: Promo) {
  if (promo.scope === 'CATEGORY') return 'bg-violet-500';
  if (promo.scope === 'MENU') return 'bg-blue-500';
  return 'bg-amber-500';
}

function PromoCard({ promo }: { promo: Promo }) {
  const { value, unit } = formatDiscountShort(promo);
  const endMs = new Date(promo.endDate).getTime();
  const isExpiringSoon = (endMs - new Date().getTime()) / 86_400_000 <= 3;
  const activeDays = promo.dayOfWeek ? promo.dayOfWeek.split(',').map(Number) : null;
  const usagePct = promo.usageLimit
    ? Math.min(100, (promo.usageCount / promo.usageLimit) * 100)
    : 0;

  return (
    <div className="relative flex rounded-2xl border bg-card overflow-visible shadow-sm">
      {/* ── Left strip ── */}
      <div
        className={cn(
          'w-[88px] shrink-0 rounded-l-2xl flex flex-col items-center justify-center py-4 px-2 gap-1 relative overflow-hidden',
          leftColor(promo),
        )}
      >
        {/* Watermark */}
        <span className="absolute text-[48px] font-black text-white/[0.07] select-none pointer-events-none leading-none rotate-[-25deg]">
          {promo.type === 'PERCENTAGE' ? '%' : 'Rp'}
        </span>

        <span className="text-[26px] font-bold text-white leading-none tracking-tight relative z-10">
          {value}
        </span>
        <span className="text-[9px] font-bold text-white/70 tracking-[2px] uppercase relative z-10">
          {unit}
        </span>
        <span className="mt-1.5 bg-white/20 rounded-full px-2 py-0.5 text-[9px] font-semibold text-white/90 text-center max-w-[72px] truncate relative z-10">
          {scopeLabel(promo)}
        </span>
      </div>

      {/* ── Dashed divider ── */}
      <div className="w-px self-stretch border-l-[1.5px] border-dashed border-border my-3 shrink-0" />

      {/* ── Right content ── */}
      <div className="flex-1 px-3 py-3 flex flex-col gap-2 min-w-0">
        {/* Title + badge */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold leading-snug">{promo.name}</p>
            {promo.description && (
              <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-snug">
                {promo.description}
              </p>
            )}
          </div>
          {promo.code ? (
            <Badge
              variant="outline"
              className="font-mono text-[10px] tracking-wide shrink-0 px-1.5 py-0.5"
            >
              {promo.code}
            </Badge>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 border border-emerald-200 text-emerald-700 px-1.5 py-0.5 text-[10px] font-semibold shrink-0">
              <Zap className="size-2.5" />
              Auto
            </span>
          )}
        </div>

        {/* Detail rows */}
        <div className="flex flex-col gap-1">
          {promo.minOrder && (
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <Receipt className="size-3 shrink-0" />
              Min. order Rp {Number(promo.minOrder).toLocaleString('id-ID')}
            </div>
          )}
          {promo.maxDiscount && (
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <Tag className="size-3 shrink-0" />
              Maks. potongan Rp {Number(promo.maxDiscount).toLocaleString('id-ID')}
            </div>
          )}
          {promo.timeStart && promo.timeEnd && (
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <Clock className="size-3 shrink-0" />
              {promo.timeStart} – {promo.timeEnd}
            </div>
          )}
          {promo.perCustomerLimit && (
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <Users className="size-3 shrink-0" />
              Maks. {promo.perCustomerLimit}x per pelanggan
            </div>
          )}
          {activeDays && (
            <div className="flex items-start gap-1.5">
              <CalendarDays className="size-3 shrink-0 text-muted-foreground mt-0.5" />
              <div className="flex gap-1 flex-wrap">
                {DAYS_SHORT.map((d, i) => (
                  <span
                    key={i}
                    className={cn(
                      'text-[9px] font-medium rounded px-1.5 py-0.5 border',
                      activeDays.includes(i)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-muted text-muted-foreground border-transparent',
                    )}
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom: expiry + quota */}
        <div className="flex items-center gap-2 pt-1.5 border-t border-dashed">
          <span className="text-[10px] text-muted-foreground shrink-0">
            s/d {formatDate(promo.endDate)}
          </span>

          {isExpiringSoon && (
            <span className="inline-flex items-center gap-1 rounded bg-red-500/10 border border-red-200 text-red-600 px-1.5 py-0.5 text-[9px] font-bold shrink-0">
              <Flame className="size-2.5" />
              Hampir habis!
            </span>
          )}

          {promo.usageLimit && (
            <div className="flex-1 flex flex-col gap-1 ml-auto">
              <div className="flex justify-between text-[9px] text-muted-foreground">
                <span>Kuota</span>
                <span>{promo.usageLimit - promo.usageCount}/{promo.usageLimit}</span>
              </div>
              <div className="h-1 rounded-full bg-muted overflow-hidden">
                <div
                  className={cn('h-full rounded-full', quotaFillColor(promo))}
                  style={{ width: `${usagePct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PromosPage() {
  const { data: promos = [], isLoading } = useActivePromos();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="size-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 pb-24 space-y-4">
      <div>
        <h1 className="text-xl font-bold">Promo Aktif</h1>
        <p className="text-sm text-muted-foreground">Promo yang sedang berlaku hari ini</p>
      </div>

      {promos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Tag className="size-12 text-muted-foreground/20 mb-3" />
          <p className="text-sm font-medium text-muted-foreground">Belum ada promo aktif</p>
          <p className="text-xs text-muted-foreground/60 mt-1">Pantau terus untuk promo menarik!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {promos.map((promo) => (
            <PromoCard key={promo.id} promo={promo} />
          ))}
        </div>
      )}
    </div>
  );
}
