import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as rewardService from '../services/rewardService';
import { RewardLedger } from '../models/RewardLedger';

export async function getRewards(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const reward = await rewardService.getOrCreateReward(req.user!._id);
    res.json({ success: true, data: reward });
  } catch (err) {
    next(err);
  }
}

export async function getRewardHistory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const history = await RewardLedger.find({ userId: req.user!._id }).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
}

export async function redeemPoints(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await rewardService.redeemRewardPoints({
      userId: req.user!._id,
      points: Number(req.body.points),
      description: req.body.description || 'Redeemed for agricultural equipment discount',
      referenceId: req.body.equipmentOrderId,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
