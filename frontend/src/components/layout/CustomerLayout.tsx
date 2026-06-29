import { Outlet, Link, useRouterState } from '@tanstack/react-router';
import { UtensilsCrossed, ShoppingCart, ClipboardList, Tag, LogOut } from 'lucide-react';
import { useCartStore } from '@/stores/cart.store';
import { useAuthStore } from '@/stores/auth.store';
import { useLogout } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/menu', label: 'Menu', icon: UtensilsCrossed },
  { to: '/promos', label: 'Promo', icon: Tag },
  { to: '/cart', label: 'Keranjang', icon: ShoppingCart },
  { to: '/orders', label: 'Pesanan', icon: ClipboardList },
];

export function CustomerLayout() {
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;
  const totalItems = useCartStore((s) => s.totalItems());
  const user = useAuthStore((s) => s.user);
  const { mutate: logout, isPending } = useLogout();

  return (
    <div className="min-h-screen bg-muted/50">
      <div className="mx-auto max-w-lg min-h-screen bg-background border-x flex flex-col shadow-sm">

        {/* Top header */}
        <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur shrink-0">
          <div className="flex items-center justify-between px-4 py-2.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">{user?.name ?? 'Customer'}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.phone}</p>
            </div>
            <button
              onClick={() => logout()}
              disabled={isPending}
              className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors disabled:opacity-50 shrink-0 ml-3"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1">
          <Outlet />
        </main>

        {/* Bottom nav */}
        <nav className="sticky bottom-0 z-50 border-t bg-background shrink-0">
          <div className="grid grid-cols-4">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => {
              const active = pathname === to;
              const isCart = to === '/cart';
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    'flex flex-col items-center justify-center gap-0.5 py-2 text-xs transition-colors relative',
                    active
                      ? 'text-primary'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <span className="relative">
                    <Icon className="h-5 w-5" />
                    {isCart && totalItems > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                        {totalItems > 9 ? '9+' : totalItems}
                      </span>
                    )}
                  </span>
                  <span>{label}</span>
                </Link>
              );
            })}
          </div>
        </nav>

      </div>
    </div>
  );
}
