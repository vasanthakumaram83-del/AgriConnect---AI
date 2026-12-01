import { Router } from 'express';
import { body } from 'express-validator';
import * as paymentController from '../controllers/paymentController';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

router.post(
  '/create-order',
  authenticate,
  [body('amount').isFloat({ min: 10, max: 500000 }).withMessage('Amount must be between ₹10 and ₹5,00,000')],
  validate,
  paymentController.createOrder
);

router.post(
  '/verify',
  authenticate,
  [body('razorpay_order_id').notEmpty().withMessage('Order ID is required')],
  validate,
  paymentController.verifyPayment
);

router.post('/webhook', paymentController.webhook);
router.get('/history', authenticate, paymentController.getPaymentHistory);

export default router;
