import { Router } from 'express';
import { accountController } from '@/controllers/account.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import { validate } from '@/middlewares/validate.middleware';
import { createKasirSchema, updateKasirSchema } from '@/validators/account.validator';

const router = Router();

router.get('/', authenticate, authorize('OWNER'), accountController.getAll);
router.get('/:id', authenticate, authorize('OWNER'), accountController.getById);
router.post('/', authenticate, authorize('OWNER'), validate(createKasirSchema), accountController.create);
router.put('/:id', authenticate, authorize('OWNER'), validate(updateKasirSchema), accountController.update);
router.delete('/:id', authenticate, authorize('OWNER'), accountController.delete);

export default router;
