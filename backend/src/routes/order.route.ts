import { Router } from 'express';
import { orderController } from '@/controllers/order.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import { validate } from '@/middlewares/validate.middleware';
import { createOrderSchema, createManualOrderSchema, updateOrderStatusSchema } from '@/validators/order.validator';

const router = Router();

router.get('/', authenticate, authorize('OWNER', 'KASIR'), orderController.getAll);
router.get('/my', authenticate, authorize('CUSTOMER'), orderController.getMyOrders);
router.get('/:id', authenticate, orderController.getById);
router.post('/', authenticate, authorize('CUSTOMER'), validate(createOrderSchema), orderController.createByCustomer);
router.post('/manual', authenticate, authorize('KASIR'), validate(createManualOrderSchema), orderController.createManual);
router.patch('/:id/status', authenticate, authorize('OWNER', 'KASIR'), validate(updateOrderStatusSchema), orderController.updateStatus);

export default router;
