import { Router } from 'express';
import { categoryController } from '@/controllers/category.controller';
import { authenticate, authorize } from '@/middlewares/auth.middleware';
import { validate } from '@/middlewares/validate.middleware';
import { createCategorySchema, updateCategorySchema } from '@/validators/category.validator';

const router = Router();

router.get('/', authenticate, categoryController.getAll);
router.get('/:id', authenticate, categoryController.getById);
router.post('/', authenticate, authorize('OWNER'), validate(createCategorySchema), categoryController.create);
router.put('/:id', authenticate, authorize('OWNER'), validate(updateCategorySchema), categoryController.update);
router.delete('/:id', authenticate, authorize('OWNER'), categoryController.delete);

export default router;
