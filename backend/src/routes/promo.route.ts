import { Router } from 'express';
import { promoController } from '@/controllers/promo.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';

const router = Router();

// Public — customer can see active promos
router.get('/active', promoController.getActive);

// Customer — validate promo code or get best auto-apply promo
router.post('/validate', authenticate, authorize('CUSTOMER'), promoController.validate);

// Kasir — validate promo by ID for manual orders
router.post('/:id/validate-kasir', authenticate, authorize('KASIR', 'OWNER'), promoController.validateForKasir);

// Owner — full CRUD
router.get('/', authenticate, authorize('OWNER'), promoController.getAll);
router.get('/:id', authenticate, authorize('OWNER'), promoController.getById);
router.post('/', authenticate, authorize('OWNER'), promoController.create);
router.put('/:id', authenticate, authorize('OWNER'), promoController.update);
router.delete('/:id', authenticate, authorize('OWNER'), promoController.delete);

export default router;
