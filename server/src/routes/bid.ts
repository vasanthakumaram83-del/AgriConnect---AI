import { Router } from 'express';
import { body } from 'express-validator';
import * as bidController from '../controllers/bidController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { bidLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/product/:productId', bidController.getProductBids);
router.get('/my-bids', authenticate, authorize('buyer'), bidController.getMyBids);

router.post(
  '/',
  authenticate,
  authorize('buyer'),
  bidLimiter,
  [
    body('productId').isMongoId().withMessage('Valid productId is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Bid amount must be positive'),
    body('quantity').isFloat({ gt: 0 }).withMessage('Quantity must be positive'),
  ],
  validate,
  bidController.placeBid
);

router.patch('/:id/accept', authenticate, authorize('farmer'), bidController.acceptBid);
router.patch('/:id/reject', authenticate, authorize('farmer'), bidController.rejectBid);

export default router;
