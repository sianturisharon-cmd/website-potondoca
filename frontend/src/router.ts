import {
  createRouter,
  createRoute,
  createRootRoute,
  redirect,
  Outlet,
} from '@tanstack/react-router';
import { useAuthStore } from '@/stores/auth.store';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { AppLayout } from '@/components/layout/AppLayout';
import { CustomerLayout } from '@/components/layout/CustomerLayout';
import { DashboardPage } from '@/pages/owner/DashboardPage';
import { MenuPage } from '@/pages/owner/MenuPage';
import { OrdersPage } from '@/pages/owner/OrdersPage';
import { ReportsPage } from '@/pages/owner/ReportsPage';
import { AccountsPage } from '@/pages/owner/AccountsPage';
import { TablesPage } from '@/pages/owner/TablesPage';
import PromoPage from '@/pages/owner/PromoPage';
import { KasirOrdersPage } from '@/pages/kasir/OrdersPage';
import { NewOrderPage } from '@/pages/kasir/NewOrderPage';
import { StockPage } from '@/pages/kasir/StockPage';
import { CustomerMenuPage } from '@/pages/customer/MenuPage';
import { CartPage } from '@/pages/customer/CartPage';
import { CustomerOrdersPage } from '@/pages/customer/OrdersPage';
import PromosPage from '@/pages/customer/PromosPage';

// ─── Root ──────────────────────────────────────────────────────────────────────
const rootRoute = createRootRoute({ component: Outlet });

// ─── Guards ────────────────────────────────────────────────────────────────────
const requireAuth = () => {
  const { isAuthenticated } = useAuthStore.getState();
  if (!isAuthenticated()) throw redirect({ to: '/login' });
};

const requireRole = (...roles: string[]) => () => {
  const { user, isAuthenticated } = useAuthStore.getState();
  if (!isAuthenticated()) throw redirect({ to: '/login' });
  if (!user || !roles.includes(user.role)) throw redirect({ to: '/' });
};

// ─── Index redirect ────────────────────────────────────────────────────────────
const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    const { user, isAuthenticated } = useAuthStore.getState();
    if (!isAuthenticated()) throw redirect({ to: '/login' });
    if (user?.role === 'OWNER') throw redirect({ to: '/owner/dashboard' });
    if (user?.role === 'KASIR') throw redirect({ to: '/kasir/orders' });
    throw redirect({ to: '/menu' });
  },
});

// ─── Auth routes (public) ──────────────────────────────────────────────────────
const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: () => {
    const { user, isAuthenticated } = useAuthStore.getState();
    if (isAuthenticated() && user) {
      if (user.role === 'OWNER') throw redirect({ to: '/owner/dashboard' });
      if (user.role === 'KASIR') throw redirect({ to: '/kasir/orders' });
      throw redirect({ to: '/menu' });
    }
  },
  component: LoginPage,
});

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  component: ForgotPasswordPage,
});

// ─── App layout (owner + kasir sidebar) ───────────────────────────────────────
const appLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  beforeLoad: requireAuth,
  component: AppLayout,
});

// ─── Owner routes ──────────────────────────────────────────────────────────────
const ownerDashboardRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/owner/dashboard',
  beforeLoad: requireRole('OWNER'),
  component: DashboardPage,
});

const ownerMenuRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/owner/menu',
  beforeLoad: requireRole('OWNER'),
  component: MenuPage,
});

const ownerOrdersRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/owner/orders',
  beforeLoad: requireRole('OWNER'),
  component: OrdersPage,
});

const ownerReportsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/owner/reports',
  beforeLoad: requireRole('OWNER'),
  component: ReportsPage,
});

const ownerAccountsRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/owner/accounts',
  beforeLoad: requireRole('OWNER'),
  component: AccountsPage,
});

const ownerTablesRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/owner/tables',
  beforeLoad: requireRole('OWNER'),
  component: TablesPage,
});

const ownerPromosRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/owner/promos',
  beforeLoad: requireRole('OWNER'),
  component: PromoPage,
});

// ─── Kasir routes ──────────────────────────────────────────────────────────────
const kasirOrdersRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/kasir/orders',
  beforeLoad: requireRole('KASIR', 'OWNER'),
  component: KasirOrdersPage,
});

const kasirOrdersNewRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/kasir/orders/new',
  beforeLoad: requireRole('KASIR', 'OWNER'),
  component: NewOrderPage,
});

const kasirStockRoute = createRoute({
  getParentRoute: () => appLayoutRoute,
  path: '/kasir/stock',
  beforeLoad: requireRole('KASIR', 'OWNER'),
  component: StockPage,
});

// ─── Customer routes (bottom nav layout) ──────────────────────────────────────
const customerRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'customer',
  beforeLoad: requireRole('CUSTOMER'),
  component: CustomerLayout,
});

const customerMenuRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/menu',
  component: CustomerMenuPage,
});

const cartRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/cart',
  component: CartPage,
});

const customerOrdersRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/orders',
  component: CustomerOrdersPage,
});

const customerPromosRoute = createRoute({
  getParentRoute: () => customerRoute,
  path: '/promos',
  component: PromosPage,
});

// ─── Router ────────────────────────────────────────────────────────────────────
const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  forgotPasswordRoute,
  appLayoutRoute.addChildren([
    ownerDashboardRoute,
    ownerMenuRoute,
    ownerOrdersRoute,
    ownerReportsRoute,
    ownerTablesRoute,
    ownerAccountsRoute,
    ownerPromosRoute,
    kasirOrdersRoute,
    kasirOrdersNewRoute,
    kasirStockRoute,
  ]),
  customerRoute.addChildren([
    customerMenuRoute,
    cartRoute,
    customerOrdersRoute,
    customerPromosRoute,
  ]),
]);

export const router = createRouter({ routeTree });

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
