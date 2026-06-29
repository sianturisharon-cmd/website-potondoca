import { useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useMenus } from '@/hooks/useMenu';
import { useCategories } from '@/hooks/useCategory';
import { useTables } from '@/hooks/useTable';
import { useCreateManualOrder } from '@/hooks/useOrder';
import { useActivePromos, useValidatePromoForKasir } from '@/hooks/usePromo';
import type { CartItem, Menu, MenuVariant } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { Plus, Minus, Trash2, ShoppingBag, UtensilsCrossed, Loader2, Tag, X } from 'lucide-react';
import { toast } from 'sonner';

const formSchema = z.object({
  customerName: z.string().min(1, 'Nama pelanggan wajib diisi'),
  tableId: z.string().optional(),
  notes: z.string().optional(),
});

type OrderForm = z.infer<typeof formSchema>;

export function NewOrderPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [selectedPromoId, setSelectedPromoId] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  const [appliedPromoName, setAppliedPromoName] = useState('');

  const { data: categories = [] } = useCategories();
  const { data: menus = [] } = useMenus({ categoryId: categoryFilter || undefined, isAvailable: true });
  const { data: tables = [] } = useTables();
  const { data: activePromos = [] } = useActivePromos();
  const createOrder = useCreateManualOrder();
  const validatePromo = useValidatePromoForKasir();

  const form = useForm<OrderForm>({
    resolver: zodResolver(formSchema),
    defaultValues: { customerName: '', tableId: '', notes: '' },
  });
  const selectedTableId = useWatch({ control: form.control, name: 'tableId' });

  const addToCart = (menu: Menu, variant?: MenuVariant) => {
    const price = Number(variant ? variant.price : menu.basePrice);
    const key = `${menu.id}-${variant?.id ?? ''}`;
    setCart((prev) => {
      const idx = prev.findIndex((c) => `${c.menuId}-${c.variantId ?? ''}` === key);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { menuId: menu.id, menu, variantId: variant?.id, variant, quantity: 1, price }];
    });
    // Reset promo when cart changes
    setSelectedPromoId('');
    setAppliedDiscount(0);
    setAppliedPromoName('');
  };

  const updateQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          `${c.menuId}-${c.variantId ?? ''}` === key ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
    setSelectedPromoId('');
    setAppliedDiscount(0);
    setAppliedPromoName('');
  };

  const handlePromoChange = async (promoId: string) => {
    setSelectedPromoId(promoId);
    setAppliedDiscount(0);
    setAppliedPromoName('');

    if (!promoId || cart.length === 0) return;

    const promoItems = cart.map((i) => ({
      menuId: i.menuId,
      categoryId: i.menu.categoryId ?? i.menu.category?.id ?? '',
      price: Number(i.price),
      quantity: i.quantity,
    }));

    try {
      const result = await validatePromo.mutateAsync({ promoId, items: promoItems });
      setAppliedDiscount(result.discountAmount);
      setAppliedPromoName(result.promoName);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? 'Promo tidak berlaku untuk pesanan ini');
      setSelectedPromoId('');
    }
  };

  const totalItems = cart.reduce((s, c) => s + c.quantity, 0);
  const totalAmount = cart.reduce((s, c) => s + c.price * c.quantity, 0);
  const finalTotal = Math.max(0, totalAmount - appliedDiscount);

  const onSubmit = (data: OrderForm) => {
    if (cart.length === 0) return;
    createOrder.mutate(
      {
        customerName: data.customerName,
        tableId: data.tableId || '',
        notes: data.notes,
        promoId: selectedPromoId || undefined,
        items: cart.map((c) => ({
          menuId: c.menuId,
          variantId: c.variantId,
          quantity: c.quantity,
        })),
      },
      { onSuccess: () => navigate({ to: '/kasir/orders' }) }
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Input Pesanan"
        description="Pilih menu lalu isi informasi pesanan"
      />

      <div className="grid gap-6 lg:grid-cols-5">

        {/* ── Kiri: Pilih Menu ── */}
        <div className="lg:col-span-3 space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Kategori
            </p>
            <div className="flex gap-2 flex-wrap">
              {[{ id: '', name: 'Semua' }, ...categories].map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryFilter(c.id)}
                  className={cn(
                    'rounded-full px-4 py-1.5 text-sm font-medium transition-colors border',
                    categoryFilter === c.id
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-background text-muted-foreground border-border hover:text-foreground hover:border-foreground/30'
                  )}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {menus.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <UtensilsCrossed className="h-8 w-8 mb-3 opacity-40" />
              <p className="text-sm">Tidak ada menu di kategori ini</p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {menus.map((menu) => {
                const activeVariants = menu.variants.filter((v) => v.isActive);
                return (
                  <div
                    key={menu.id}
                    className="rounded-xl border bg-background p-4 space-y-3 hover:shadow-sm transition-shadow"
                  >
                    <div>
                      <p className="font-semibold text-sm leading-snug">{menu.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{menu.category.name}</p>
                    </div>

                    {activeVariants.length > 0 ? (
                      <div className="flex gap-1.5 flex-wrap">
                        {activeVariants.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => addToCart(menu, v)}
                            className="rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-primary hover:text-primary-foreground hover:border-primary active:scale-95"
                          >
                            {v.name} · {formatCurrency(v.price)}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-primary">
                          {formatCurrency(menu.basePrice)}
                        </span>
                        <button
                          type="button"
                          onClick={() => addToCart(menu)}
                          className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground hover:bg-primary/90 active:scale-95 transition-all"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Kanan: Panel Pesanan ── */}
        <div className="lg:col-span-2">
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="lg:sticky lg:top-6 space-y-4">

              {/* Informasi Pesanan */}
              <div className="rounded-xl border bg-background p-5 space-y-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Informasi Pesanan
                </p>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Nama Pelanggan</Label>
                  <Input
                    {...form.register('customerName')}
                    className="h-10"
                    placeholder="Contoh: Budi"
                  />
                  {form.formState.errors.customerName && (
                    <p className="text-xs text-destructive">{form.formState.errors.customerName.message}</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Meja <span className="text-muted-foreground font-normal">(opsional)</span></Label>
                  <Select
                    value={selectedTableId}
                    onValueChange={(v) => form.setValue('tableId', v ?? '')}
                  >
                    <SelectTrigger className="h-10">
                      <SelectValue placeholder="Pilih meja atau takeaway" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">Takeaway (tanpa meja)</SelectItem>
                      {tables.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          Meja {t.number}
                          {t.status === 'TERISI' && (
                            <span className="text-muted-foreground ml-1">(Terisi)</span>
                          )}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Item Pesanan */}
              <div className="rounded-xl border bg-background p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Item Pesanan
                    {totalItems > 0 && (
                      <span className="ml-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold normal-case tracking-normal">
                        {totalItems}
                      </span>
                    )}
                  </p>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCart([]);
                        setSelectedPromoId('');
                        setAppliedDiscount(0);
                        setAppliedPromoName('');
                      }}
                      className="text-xs text-destructive hover:underline transition-colors"
                    >
                      Hapus semua
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                    <ShoppingBag className="h-7 w-7 mb-2 opacity-30" />
                    <p className="text-sm">Pilih menu dari daftar kiri</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-0.5">
                    {cart.map((item) => {
                      const key = `${item.menuId}-${item.variantId ?? ''}`;
                      return (
                        <div key={key} className="flex items-center gap-2 rounded-lg bg-muted/30 px-3 py-2.5">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium leading-snug truncate">
                              {item.menu.name}
                              {item.variant && (
                                <Badge variant="outline" className="ml-1.5 text-[10px] py-0 font-normal">
                                  {item.variant.name}
                                </Badge>
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {formatCurrency(item.price)} × {item.quantity} ={' '}
                              <span className="font-semibold text-foreground">
                                {formatCurrency(item.price * item.quantity)}
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              className="h-7 w-7 rounded-full border flex items-center justify-center hover:bg-background transition-colors"
                              onClick={() => updateQty(key, -1)}
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-6 text-center text-sm font-semibold">{item.quantity}</span>
                            <button
                              type="button"
                              className="h-7 w-7 rounded-full border flex items-center justify-center hover:bg-background transition-colors"
                              onClick={() => updateQty(key, 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              className="h-7 w-7 rounded-full flex items-center justify-center text-destructive hover:bg-destructive/10 transition-colors ml-0.5"
                              onClick={() => setCart((p) => p.filter((c) => `${c.menuId}-${c.variantId ?? ''}` !== key))}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Promo */}
              {cart.length > 0 && activePromos.length > 0 && (
                <div className="rounded-xl border bg-background p-5 space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Tag className="size-3.5" /> Promo
                  </p>

                  {appliedDiscount > 0 ? (
                    <div className="flex items-center justify-between rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2">
                      <div>
                        <p className="text-sm font-semibold text-emerald-700">{appliedPromoName}</p>
                        <p className="text-xs text-emerald-600">Hemat {formatCurrency(appliedDiscount)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedPromoId('');
                          setAppliedDiscount(0);
                          setAppliedPromoName('');
                        }}
                        className="text-emerald-500 hover:text-emerald-700"
                      >
                        <X className="size-4" />
                      </button>
                    </div>
                  ) : (
                    <Select
                      value={selectedPromoId}
                      onValueChange={(v) => void handlePromoChange(v as string)}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="Pilih promo (opsional)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">Tanpa promo</SelectItem>
                        {activePromos.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                            {p.type === 'PERCENTAGE' ? ` (${p.value}%)` : ` (-Rp ${Number(p.value).toLocaleString('id-ID')})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {validatePromo.isPending && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Loader2 className="size-3 animate-spin" /> Memvalidasi promo...
                    </p>
                  )}
                </div>
              )}

              {/* Catatan */}
              <div className="rounded-xl border bg-background px-5 py-4 space-y-2">
                <Label className="text-sm font-medium">
                  Catatan <span className="text-muted-foreground font-normal">(opsional)</span>
                </Label>
                <Textarea
                  {...form.register('notes')}
                  rows={2}
                  className="resize-none"
                  placeholder="Tanpa bawang, extra pedas..."
                />
              </div>

              {/* Total & Submit */}
              <div className="rounded-xl border bg-background p-5 space-y-4">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>{totalItems} item dipilih</span>
                    <span>{cart.length} jenis menu</span>
                  </div>
                  {appliedDiscount > 0 && (
                    <div className="flex justify-between text-sm text-emerald-600">
                      <span>Diskon ({appliedPromoName})</span>
                      <span>- {formatCurrency(appliedDiscount)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between items-center">
                    <span className="font-semibold">Total</span>
                    <span className="text-lg font-bold text-primary">{formatCurrency(finalTotal)}</span>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 text-base font-semibold"
                  disabled={cart.length === 0 || createOrder.isPending}
                >
                  {createOrder.isPending ? (
                    <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Memproses...</>
                  ) : cart.length === 0 ? (
                    'Pilih menu terlebih dahulu'
                  ) : (
                    `Buat Pesanan · ${formatCurrency(finalTotal)}`
                  )}
                </Button>
              </div>

            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
