import { Link, useRouterState } from '@tanstack/react-router';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  LayoutDashboard,
  UtensilsCrossed,
  ShoppingBag,
  BarChart2,
  Users,
  Package,
  ClipboardList,
  ChevronUp,
  LogOut,
  Store,
  PlusSquare,
  Grid3X3,
  Tag,
} from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import { useLogout } from '@/hooks/useAuth';
import type { Role } from '@/types';

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
}

const OWNER_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/owner/dashboard', icon: LayoutDashboard },
  { label: 'Kelola Menu', to: '/owner/menu', icon: UtensilsCrossed },
  { label: 'Kelola Pesanan', to: '/owner/orders', icon: ShoppingBag },
  { label: 'Kelola Meja', to: '/owner/tables', icon: Grid3X3 },
  { label: 'Laporan', to: '/owner/reports', icon: BarChart2 },
  { label: 'Kelola Akun', to: '/owner/accounts', icon: Users },
  { label: 'Promo', to: '/owner/promos', icon: Tag },
];

const KASIR_NAV: NavItem[] = [
  { label: 'Pesanan Masuk', to: '/kasir/orders', icon: ClipboardList },
  { label: 'Input Pesanan', to: '/kasir/orders/new', icon: PlusSquare },
  { label: 'Kelola Stok', to: '/kasir/stock', icon: Package },
];

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  OWNER: OWNER_NAV,
  KASIR: KASIR_NAV,
  CUSTOMER: [],
};

export function AppSidebar() {
  const { user } = useAuthStore();
  const logout = useLogout();
  const routerState = useRouterState();
  const pathname = routerState.location.pathname;

  const navItems = user ? NAV_BY_ROLE[user.role] : [];

  const isActive = (to: string) => pathname === to;

  return (
    <Sidebar>
      <SidebarHeader className="px-4 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shrink-0 shadow-sm">
            <Store className="h-4.5 w-4.5" />
          </div>
          <div>
            <p className="font-bold text-sm leading-none">Potondoca</p>
            <p className="text-xs text-muted-foreground leading-none mt-1">Cafe Management</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup className="py-2">
          <SidebarGroupLabel className="px-3 mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
            Navigasi
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {navItems.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    render={<Link to={item.to} />}
                    isActive={isActive(item.to)}
                    size="lg"
                    className="px-3 gap-3 rounded-xl"
                  >
                    <item.icon className="h-4.5 w-4.5 shrink-0" />
                    <span className="font-medium">{item.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-3 py-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-xl p-3 text-sm text-left outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="text-xs bg-primary text-primary-foreground font-semibold">
                    {user?.name?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start min-w-0 flex-1">
                  <span className="font-semibold leading-none truncate text-sm">{user?.name}</span>
                  <span className="text-xs text-muted-foreground capitalize leading-none mt-1">
                    {user?.role.toLowerCase()}
                  </span>
                </div>
                <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-52">
                <DropdownMenuItem
                  onClick={() => logout.mutate()}
                  className="text-destructive focus:text-destructive cursor-pointer gap-2 py-2.5"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar dari Akun
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
