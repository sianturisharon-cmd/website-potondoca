import { Router } from 'express';
import { reportController } from '@/controllers/report.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';

const router = Router();

router.get('/dashboard', authenticate, authorize('OWNER'), reportController.getDashboard);
router.get('/sales', authenticate, authorize('OWNER'), reportController.getSales);
router.get('/summary', authenticate, authorize('OWNER'), reportController.getSummary);

export default router;
