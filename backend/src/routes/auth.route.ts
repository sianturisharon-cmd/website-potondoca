import { Router } from 'express';
import { authController } from '@/controllers/auth.controller';
import { authenticate } from '@/middlewares/auth.middleware';
import { validate } from '@/middlewares/validate.middleware';
import {
  staffLoginSchema,
  customerRequestOtpSchema,
  customerVerifyOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '@/validators/auth.validator';
import rateLimit from 'express-rate-limit';

const otpLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 3,
  message: { success: false, message: 'Terlalu banyak permintaan OTP, coba lagi 5 menit lagi' },
});

const router = Router();

router.post('/login', validate(staffLoginSchema), authController.staffLogin);
router.post('/customer/request-otp', otpLimiter, validate(customerRequestOtpSchema), authController.customerRequestOtp);
router.post('/customer/verify-otp', validate(customerVerifyOtpSchema), authController.customerVerifyOtp);
router.post('/forgot-password', otpLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);
router.post('/refresh', authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.me);

export default router;
