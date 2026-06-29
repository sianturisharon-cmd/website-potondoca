import { Router } from 'express';
import authRoutes from './auth.route';
import categoryRoutes from './category.route';
import tableRoutes from './table.route';
import menuRoutes from './menu.route';
import accountRoutes from './account.route';
import stockRoutes from './stock.route';
import orderRoutes from './order.route';
import reportRoutes from './report.route';
import paymentRoutes from './payment.route';
import promoRoutes from './promo.route';

const router = Router();

router.use('/auth', authRoutes);
router.use('/categories', categoryRoutes);
router.use('/tables', tableRoutes);
router.use('/menus', menuRoutes);
router.use('/accounts', accountRoutes);
router.use('/ingredients', stockRoutes);
router.use('/orders', orderRoutes);
router.use('/reports', reportRoutes);
router.use('/payments', paymentRoutes);
router.use('/promos', promoRoutes);

export default router;
