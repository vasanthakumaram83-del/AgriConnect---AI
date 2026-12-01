import { Router } from 'express';
import { body } from 'express-validator';
import * as rewardController from '../controllers/rewardController';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();

router.get('/', authenticate, authorize('farmer'), rewardController.getRewards);
router.get('/history', authenticate, authorize('farmer'), rewardController.getRewardHistory);
router.post(
  '/redeem',
  authenticate,
  authorize('farmer'),
  [body('points').isInt({ min: 1 }).withMessage('Points must be a positive integer')],
  validate,
  rewardController.redeemPoints
);

export default router;
