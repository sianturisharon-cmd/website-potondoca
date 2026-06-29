import { useState } from 'react';
import { useMenus } from '@/hooks/useMenu';
import { useCategories } from '@/hooks/useCategory';
import { useCartStore } from '@/stores/cart.store';
import type { Menu, MenuVariant } from '@/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils';
import { Plus, UtensilsCrossed } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { getMenuImage } from '@/lib/menu-images';

export function CustomerMenuPage() {
  const [categoryFilter, setCategoryFilter] = useState('');
  const [menuDetail, setMenuDetail] = useState<Menu | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<MenuVariant | null>(null);

  const { data: categories = [] } = useCategories();
  const { data: menus = [], isLoading } = useMenus({
    categoryId: categoryFilter || undefined,
    isAvailable: true,
  });
  const addItem = useCartStore((s) => s.addItem);

  const handleAddToCart = (menu: Menu, variant?: MenuVariant) => {
    addItem(menu, variant);
    toast.success(`${menu.name} ditambahkan`, { duration: 1500 });
    setMenuDetail(null);
    setSelectedVariant(null);
  };

  const handleMenuClick = (menu: Menu) => {
    const activeVariants = menu.variants.filter((v) => v.isActive);
    if (activeVariants.length > 0) {
      setSelectedVariant(null);
      setMenuDetail(menu);
    } else {
      handleAddToCart(menu);
    }
  };

  return (
    <div className="flex flex-col">
      {/* Page title */}
      <div className="px-4 py-3 border-b max-w-lg mx-auto w-full">
        <h1 className="text-lg font-bold">Menu Kami</h1>
      </div>

      {/* Sticky category pills — top-14 accounts for the CustomerLayout header height */}
      <div className="sticky top-14 z-30 bg-background/95 backdrop-blur border-b">
        {/* Category pills */}
        <div className="max-w-lg mx-auto w-full px-4 py-2.5">
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {[{ id: '', name: 'Semua' }, ...categories].map((c) => (
              <button
                key={c.id}
                onClick={() => setCategoryFilter(c.id)}
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                  categoryFilter === c.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80'
                )}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Menu grid */}
      <div className="max-w-lg mx-auto w-full px-4 py-4">
        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded-xl border overflow-hidden">
                <Skeleton className="h-36 w-full" />
                <div className="p-3 space-y-1.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : menus.length === 0 ? (
          <div className="text-center py-20">
            <UtensilsCrossed className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Tidak ada menu di kategori ini</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {menus.map((menu) => (
              <button
                key={menu.id}
                type="button"
                className="text-left rounded-xl border bg-background hover:shadow-md transition-all active:scale-[0.97] overflow-hidden"
                onClick={() => handleMenuClick(menu)}
              >
                {getMenuImage(menu) ? (
                  <img
                    src={getMenuImage(menu)}
                    alt={menu.name}
                    className="w-full h-36 object-cover"
                  />
                ) : (
                  <div className="w-full h-36 bg-muted flex items-center justify-center">
                    <UtensilsCrossed className="h-8 w-8 text-muted-foreground/50" />
                  </div>
                )}
                <div className="p-3">
                  <p className="font-semibold text-sm leading-snug line-clamp-2">{menu.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{menu.category.name}</p>
                  <div className="flex items-center justify-between mt-2">
                    {menu.variants.filter((v) => v.isActive).length > 0 ? (
                      <span className="text-xs text-muted-foreground">Pilih ukuran ›</span>
                    ) : (
                      <span className="text-sm font-bold text-primary">
                        {formatCurrency(menu.basePrice)}
                      </span>
                    )}
                    <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center shrink-0">
                      <Plus className="h-3.5 w-3.5 text-primary-foreground" />
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Variant picker dialog */}
      <Dialog open={!!menuDetail} onOpenChange={(open) => !open && setMenuDetail(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{menuDetail?.name}</DialogTitle>
          </DialogHeader>
          {menuDetail && (
            <div className="space-y-4">
              {menuDetail.description && (
                <p className="text-sm text-muted-foreground leading-relaxed">{menuDetail.description}</p>
              )}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Pilih Ukuran</p>
                {menuDetail.variants.filter((v) => v.isActive).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={cn(
                      'w-full flex items-center justify-between p-3 rounded-xl border text-sm transition-all',
                      selectedVariant?.id === v.id
                        ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                        : 'border-border hover:border-primary/40 hover:bg-muted/30'
                    )}
                    onClick={() => setSelectedVariant(v)}
                  >
                    <span className="font-medium">{v.name}</span>
                    <span className="font-bold text-primary">{formatCurrency(v.price)}</span>
                  </button>
                ))}
              </div>
              <Button
                className="w-full"
                size="lg"
                disabled={!selectedVariant}
                onClick={() => selectedVariant && handleAddToCart(menuDetail, selectedVariant)}
              >
                {selectedVariant
                  ? `Tambah – ${formatCurrency(selectedVariant.price)}`
                  : 'Pilih ukuran terlebih dahulu'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
