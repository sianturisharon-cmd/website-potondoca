import { startTransition, useCallback, useEffect, useState } from 'react';
import { useNavigate, Link } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useCartStore } from '@/stores/cart.store';
import { useCreateOrder } from '@/hooks/useOrder';
import { useTables, tableKeys } from '@/hooks/useTable';
import { useValidatePromo } from '@/hooks/usePromo';
import { useAuthStore } from '@/stores/auth.store';
import { wsClient } from '@/lib/websocket';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/shared/EmptyState';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { ShoppingCart, Minus, Plus, ShoppingBag, MapPin, Tag, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import type { PromoValidationResult } from '@/types';

const checkoutSchema = z.object({
  notes: z.string().optional(),
});
type CheckoutForm = z.infer<typeof checkoutSchema>;

export function CartPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { user, accessToken } = useAuthStore();

  const items = useCartStore((s) => s.items);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const totalAmount = useCartStore((s) => s.totalAmount());
  const createOrder = useCreateOrder();

  const { data: tables = [] } = useTables();
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationResult | null>(null);
  const [promoError, setPromoError] = useState('');
  const [promoRemovedByUser, setPromoRemovedByUser] = useState(false);

  const validatePromo = useValidatePromo();

  // Key derived from cart contents — changes whenever item list changes
  const cartKey = items.map((i) => `${i.menuId}:${i.variantId ?? ''}:${i.quantity}`).join('|');

  // When cart changes: clear promo state and allow auto-check to re-run
  useEffect(() => {
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError('');
    setPromoRemovedByUser(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey]);

  // Auto-apply best promo whenever cart is ready and user hasn't manually removed it
  useEffect(() => {
    if (items.length === 0 || promoCode || promoRemovedByUser) return;

    const promoItems = items.map((i) => ({
      menuId: i.menuId,
      categoryId: i.menu.categoryId ?? i.menu.category?.id ?? '',
      price: Number(i.price),
      quantity: i.quantity,
    }));

    validatePromo.mutateAsync({ items: promoItems })
      .then((r) => { if (r) setAppliedPromo(r); })
      .catch(() => { /* tidak ada promo otomatis */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cartKey, promoRemovedByUser]);

  const allOccupied = tables.length > 0 && tables.every((t) => t.status === 'TERISI');

  const form = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { notes: '' },
  });

  const onTableUpdate = useCallback(() => {
    void qc.invalidateQueries({ queryKey: tableKeys.all });
  }, [qc]);

  useEffect(() => {
    if (!accessToken || !user) return;
    wsClient.connect(`customer-${user.id}`, accessToken);
    wsClient.on('TABLE_STATUS_UPDATED', onTableUpdate);
    return () => wsClient.off('TABLE_STATUS_UPDATED', onTableUpdate);
  }, [accessToken, user, onTableUpdate]);

  useEffect(() => {
    if (!selectedTableId) return;
    const table = tables.find((t) => t.id === selectedTableId);
    if (table?.status === 'TERISI') startTransition(() => setSelectedTableId(''));
  }, [tables, selectedTableId]);

  const buildPromoItems = () =>
    items.map((i) => ({
      menuId: i.menuId,
      categoryId: i.menu.categoryId ?? i.menu.category?.id ?? '',
      price: Number(i.price),
      quantity: i.quantity,
    }));

  const handleApplyPromo = async () => {
    setPromoError('');
    setAppliedPromo(null);
    try {
      const result = await validatePromo.mutateAsync({
        code: promoCode.trim() || undefined,
        items: buildPromoItems(),
      });
      if (result) {
        setAppliedPromo(result);
      } else {
        setPromoError('Tidak ada promo yang berlaku saat ini');
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setPromoError(msg ?? 'Kode promo tidak valid');
    }
  };

  const removePromo = () => {
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError('');
    setPromoRemovedByUser(true);
  };

  const discount = appliedPromo?.discountAmount ?? 0;
  const finalTotal = Math.max(0, totalAmount - discount);

  const onSubmit = (data: CheckoutForm) => {
    createOrder.mutate(
      {
        tableId: selectedTableId || undefined,
        notes: data.notes,
        promoCode: appliedPromo ? (promoCode.trim() || '') : undefined,
        items: items.map((i) => ({ menuId: i.menuId, variantId: i.variantId, quantity: i.quantity })),
      },
      {
        onSuccess: () => {
          clearCart();
          navigate({ to: '/orders' });
        },
      }
    );
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col">
        <div className="border-b px-4 py-3 max-w-lg mx-auto w-full">
          <h1 className="font-bold text-lg">Keranjang</h1>
        </div>
        <div className="flex-1 flex items-center justify-center py-24">
          <EmptyState
            icon={ShoppingCart}
            title="Keranjang kosong"
            description="Tambahkan menu yang kamu suka"
            action={
              <Link to="/menu">
                <Button>Lihat Menu</Button>
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="border-b px-4 py-3 max-w-lg mx-auto w-full">
        <h1 className="font-bold text-lg">Keranjang</h1>
        <p className="text-xs text-muted-foreground">{items.length} item dipilih</p>
      </div>

      <div className="max-w-lg mx-auto w-full px-4 py-4 space-y-5">

        {/* Items */}
        <div className="space-y-3">
          {items.map((item) => {
            const key = `${item.menuId}-${item.variantId ?? 'base'}`;
            return (
              <div key={key} className="flex items-center gap-3 rounded-xl border p-3">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm leading-snug">
                    {item.menu.name}
                    {item.variant && (
                      <Badge variant="outline" className="ml-1.5 text-xs font-normal">{item.variant.name}</Badge>
                    )}
                  </p>
                  <p className="text-xs text-primary font-semibold mt-0.5">{formatCurrency(item.price)}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    className="h-7 w-7 rounded-full border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => updateQuantity(item.menuId, item.variantId, item.quantity - 1)}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                  <button
                    className="h-7 w-7 rounded-full border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => updateQuantity(item.menuId, item.variantId, item.quantity + 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
                <div className="text-right shrink-0 min-w-16">
                  <p className="text-sm font-bold">{formatCurrency(item.price * item.quantity)}</p>
                  <button
                    className="text-xs text-destructive hover:underline mt-0.5"
                    onClick={() => removeItem(item.menuId, item.variantId)}
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <Separator />

        {/* Promo section */}
        <div className="space-y-2">
          <Label className="font-medium flex items-center gap-1.5">
            <Tag className="size-4" /> Kode Promo
          </Label>

          {appliedPromo ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold text-emerald-700">{appliedPromo.promoName}</p>
                  <p className="text-xs text-emerald-600">
                    Hemat {formatCurrency(appliedPromo.discountAmount)}
                  </p>
                </div>
              </div>
              <button onClick={removePromo} className="text-emerald-600 hover:text-emerald-800">
                <XCircle className="size-4" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="Masukkan kode promo (opsional)"
                className="font-mono"
                onKeyDown={(e) => e.key === 'Enter' && void handleApplyPromo()}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleApplyPromo()}
                disabled={validatePromo.isPending}
                className="shrink-0"
              >
                {validatePromo.isPending ? <Loader2 className="size-4 animate-spin" /> : 'Terapkan'}
              </Button>
            </div>
          )}

          {promoError && (
            <p className="text-xs text-destructive flex items-center gap-1">
              <XCircle className="size-3" /> {promoError}
            </p>
          )}
          {validatePromo.isPending && !appliedPromo && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Loader2 className="size-3 animate-spin" /> Mengecek promo terbaik...
            </p>
          )}
          {!validatePromo.isPending && !appliedPromo && !promoError && (
            <p className="text-xs text-muted-foreground">
              Kosongkan untuk otomatis mendapatkan promo terbaik
            </p>
          )}
        </div>

        <Separator />

        {/* Table picker */}
        <div className="space-y-3">
          <div>
            <Label className="font-medium">Pilih Tempat Duduk</Label>
            <p className="text-xs text-muted-foreground mt-0.5">Opsional — pilih meja atau pesan untuk dibawa pulang</p>
          </div>

          {allOccupied && (
            <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-700 text-center">
              Semua meja sedang terisi — pilih Takeaway untuk tetap memesan
            </div>
          )}

          <div className="grid grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => setSelectedTableId('')}
              className={cn(
                'flex flex-col items-center justify-center rounded-xl border py-3 px-1 gap-1 transition-colors text-xs font-medium',
                selectedTableId === ''
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background border-border hover:border-primary/60 text-foreground'
              )}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Takeaway</span>
            </button>

            {tables.map((table) => {
              const occupied = table.status === 'TERISI';
              const selected = selectedTableId === table.id;
              return (
                <button
                  key={table.id}
                  type="button"
                  disabled={occupied}
                  onClick={() => setSelectedTableId(table.id)}
                  className={cn(
                    'flex flex-col items-center justify-center rounded-xl border py-3 px-1 gap-1 transition-colors text-xs font-medium',
                    selected
                      ? 'bg-primary text-primary-foreground border-primary'
                      : occupied
                        ? 'bg-muted/40 text-muted-foreground border-muted cursor-not-allowed'
                        : 'bg-background border-border hover:border-primary/60 text-foreground'
                  )}
                >
                  <MapPin className={cn('h-4 w-4', occupied && !selected && 'opacity-40')} />
                  <span className="font-bold">{table.number}</span>
                  <span className={cn('text-[10px]', occupied ? 'text-destructive/70' : 'text-emerald-600', selected && 'text-primary-foreground/80')}>
                    {occupied ? 'Terisi' : 'Tersedia'}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground">
            {selectedTableId
              ? `Meja ${tables.find((t) => t.id === selectedTableId)?.number} dipilih`
              : 'Takeaway (tanpa meja)'}
          </p>
        </div>

        <Separator />

        {/* Notes + Total + Submit */}
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label className="font-medium">Catatan (opsional)</Label>
            <Input {...form.register('notes')} placeholder="Tanpa gula, extra pedas, alergi..." />
          </div>

          <div className="rounded-xl bg-muted/40 p-4 space-y-2">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} item)</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-sm text-emerald-600">
                <span>Diskon ({appliedPromo?.promoName})</span>
                <span>- {formatCurrency(discount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between font-bold text-base">
              <span>Total</span>
              <span className="text-primary">{formatCurrency(finalTotal)}</span>
            </div>
          </div>

          <Button type="submit" className="w-full h-12 text-base font-semibold" disabled={createOrder.isPending}>
            {createOrder.isPending ? 'Memproses pesanan...' : `Pesan Sekarang · ${formatCurrency(finalTotal)}`}
          </Button>
        </form>
      </div>
    </div>
  );
}
