import { Router } from 'express';
import { menuController } from '@/controllers/menu.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import { validate } from '@/middlewares/validate.middleware';
import { updateMenuSchema, upsertVariantsSchema } from '@/validators/menu.validator';

const router = Router();

// Public — customer bisa lihat menu
router.get('/', authenticate, menuController.getAll);
router.get('/:id', authenticate, menuController.getById);

// Owner only — kelola menu
router.post('/', authenticate, authorize('OWNER'), menuController.create);
router.put('/:id', authenticate, authorize('OWNER'), validate(updateMenuSchema), menuController.update);
router.put('/:id/variants', authenticate, authorize('OWNER'), validate(upsertVariantsSchema), menuController.upsertVariants);
router.delete('/:id', authenticate, authorize('OWNER'), menuController.delete);

export default router;
