import mongoose from 'mongoose';
import { Reward, IReward } from '../models/Reward';
import { RewardLedger, IRewardLedger } from '../models/RewardLedger';
import { BadRequestError } from '../utils/errors';
import { createNotification } from './notificationService';

function calculateTier(totalPoints: number): IReward['tier'] {
  if (totalPoints >= 5000) return 'platinum';
  if (totalPoints >= 2000) return 'gold';
  if (totalPoints >= 500) return 'silver';
  return 'bronze';
}

export async function getOrCreateReward(userId: string | mongoose.Types.ObjectId): Promise<IReward> {
  let reward = await Reward.findOne({ userId });
  if (!reward) {
    reward = await Reward.create({ userId, totalPoints: 0, availablePoints: 0, redeemedPoints: 0, tier: 'bronze' });
  }
  return reward;
}

export async function creditRewardPoints(params: {
  userId: string | mongoose.Types.ObjectId;
  points: number;
  source: IRewardLedger['source'];
  description: string;
  referenceId?: string;
  idempotencyKey: string;
}): Promise<{ reward: IReward; ledgerEntry: IRewardLedger; alreadyCredited: boolean }> {
  const existingLedger = await RewardLedger.findOne({ idempotencyKey: params.idempotencyKey });
  if (existingLedger) {
    const reward = await getOrCreateReward(params.userId);
    return { reward, ledgerEntry: existingLedger, alreadyCredited: true };
  }

  const reward = await getOrCreateReward(params.userId);
  const newTotal = reward.totalPoints + params.points;
  const newTier = calculateTier(newTotal);

  const updatedReward = await Reward.findOneAndUpdate(
    { _id: reward._id },
    {
      $inc: { totalPoints: params.points, availablePoints: params.points },
      $set: { tier: newTier },
    },
    { new: true }
  );

  const ledgerEntry = await RewardLedger.create({
    rewardId: reward._id,
    userId: params.userId,
    type: 'earned',
    points: params.points,
    source: params.source,
    referenceId: params.referenceId,
    description: params.description,
    idempotencyKey: params.idempotencyKey,
  });

  await createNotification({
    userId: params.userId,
    type: 'reward_earned',
    title: `+${params.points} Reward Points Earned!`,
    message: params.description,
    data: { points: params.points, availablePoints: updatedReward?.availablePoints },
    emailTemplate: 'reward_credited',
    emailData: { Points: params.points, Reason: params.description },
  });

  return { reward: updatedReward || reward, ledgerEntry, alreadyCredited: false };
}

export async function redeemRewardPoints(params: {
  userId: string | mongoose.Types.ObjectId;
  points: number;
  description: string;
  referenceId?: string;
}): Promise<{ reward: IReward; discountRupees: number }> {
  if (params.points <= 0) {
    throw new BadRequestError('Points to redeem must be positive', 'INVALID_POINTS');
  }

  // Atomic check-and-deduct so balance can never go negative
  const updatedReward = await Reward.findOneAndUpdate(
    { userId: params.userId, availablePoints: { $gte: params.points } },
    {
      $inc: { availablePoints: -params.points, redeemedPoints: params.points },
    },
    { new: true }
  );

  if (!updatedReward) {
    throw new BadRequestError('Insufficient reward points available', 'INSUFFICIENT_REWARD_POINTS');
  }

  await RewardLedger.create({
    rewardId: updatedReward._id,
    userId: params.userId,
    type: 'redeemed',
    points: params.points,
    source: 'redemption',
    referenceId: params.referenceId,
    description: params.description,
  });

  // 1 Reward Point = ₹1 discount credit (platform loyalty credit, not cash)
  return { reward: updatedReward, discountRupees: params.points };
}
