import { Router } from 'express';
import { body } from 'express-validator';
import * as authController from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { authLimiter, otpLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post(
  '/request-otp',
  otpLimiter,
  [body('phone').trim().isLength({ min: 10, max: 15 }).withMessage('Valid 10-digit Indian mobile number is required')],
  validate,
  authController.requestOtpHandler
);

router.post(
  '/verify-otp',
  otpLimiter,
  [
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('otp').trim().isLength({ min: 4, max: 8 }).withMessage('Valid OTP is required'),
  ],
  validate,
  authController.verifyOtpHandler
);

router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('phone').trim().isLength({ min: 10, max: 15 }).withMessage('Valid mobile number is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('role').isIn(['farmer', 'buyer']).withMessage('Role must be farmer or buyer'),
  ],
  validate,
  authController.register
);

router.post(
  '/login',
  authLimiter,
  [
    body('phone').trim().notEmpty().withMessage('Phone number is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  authController.login
);

router.post('/refresh', authController.refresh);
router.get('/me', authenticate, authController.getMe);
router.patch('/language', authenticate, [body('language').notEmpty()], validate, authController.updateLanguage);
router.put('/profile', authenticate, authController.updateProfile);
router.post('/logout', authenticate, authController.logout);

export default router;
