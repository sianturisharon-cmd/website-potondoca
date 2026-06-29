import { Outlet, useRouterState } from '@tanstack/react-router';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { AppSidebar } from './AppSidebar';

const ROUTE_TITLES: Record<string, string> = {
  '/owner/dashboard': 'Dashboard',
  '/owner/menu': 'Kelola Menu',
  '/owner/orders': 'Kelola Pesanan',
  '/owner/reports': 'Laporan Penjualan',
  '/owner/accounts': 'Kelola Akun Kasir',
  '/kasir/orders': 'Pesanan Masuk',
  '/kasir/orders/new': 'Input Pesanan Manual',
  '/kasir/stock': 'Kelola Stok',
};

export function AppLayout() {
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;
  const title = ROUTE_TITLES[pathname] ?? 'Potondoca';

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-4" />
          <span className="text-sm font-medium text-foreground">{title}</span>
        </header>
        <main className="flex-1 p-6 flex flex-col min-h-0">
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
