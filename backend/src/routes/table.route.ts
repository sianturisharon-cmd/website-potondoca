import { Router } from 'express';
import { tableController } from '@/controllers/table.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import { validate } from '@/middlewares/validate.middleware';
import { createTableSchema, updateTableStatusSchema } from '@/validators/table.validator';

const router = Router();

router.get('/', authenticate, tableController.getAll);
router.get('/:id', authenticate, tableController.getById);
router.post('/', authenticate, authorize('OWNER'), validate(createTableSchema), tableController.create);
router.patch('/:id/status', authenticate, authorize('OWNER', 'KASIR'), validate(updateTableStatusSchema), tableController.updateStatus);
router.delete('/:id', authenticate, authorize('OWNER'), tableController.delete);

export default router;
