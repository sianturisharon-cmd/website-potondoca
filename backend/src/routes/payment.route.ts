import { Router } from 'express';
import { paymentController } from '@/controllers/payment.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';

const router = Router();

// Customer requests snap token for their order
router.post('/orders/:id/snap-token', authenticate, authorize('CUSTOMER'), paymentController.getSnapToken);

// Manually pull latest status from Midtrans (useful when webhook can't reach localhost)
router.get('/orders/:id/check-status', authenticate, authorize('CUSTOMER'), paymentController.checkStatus);

// Kasir/Owner: force-sync payment status from Midtrans for any order
router.post('/orders/:id/sync', authenticate, authorize('KASIR', 'OWNER'), paymentController.syncStatus);

// Get QRIS URL for payment simulator testing (customer: own order; kasir/owner: any order)
router.get('/orders/:id/qris-info', authenticate, authorize('CUSTOMER', 'KASIR', 'OWNER'), paymentController.getQrisInfo);

// Midtrans webhook — no auth (Midtrans server calls this)
router.post('/webhook', paymentController.webhook);

export default router;
