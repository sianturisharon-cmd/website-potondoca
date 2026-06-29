import { Router } from 'express';
import { stockController } from '@/controllers/stock.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import { validate } from '@/middlewares/validate.middleware';
import { createIngredientSchema, updateIngredientSchema, stockAdjustSchema } from '@/validators/stock.validator';

const router = Router();

router.get('/low', authenticate, authorize('OWNER', 'KASIR'), stockController.getLowStocks);
router.get('/', authenticate, authorize('OWNER', 'KASIR'), stockController.getAllIngredients);
router.get('/:id', authenticate, authorize('OWNER', 'KASIR'), stockController.getIngredientById);
router.get('/:id/stock', authenticate, authorize('OWNER', 'KASIR'), stockController.getStock);
router.post('/', authenticate, authorize('KASIR'), validate(createIngredientSchema), stockController.createIngredient);
router.put('/:id', authenticate, authorize('KASIR'), validate(updateIngredientSchema), stockController.updateIngredient);
router.patch('/:id/adjust', authenticate, authorize('KASIR'), validate(stockAdjustSchema), stockController.adjustStock);
router.delete('/:id', authenticate, authorize('KASIR'), stockController.deleteIngredient);

export default router;
