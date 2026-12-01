import mongoose, { Document, Schema } from 'mongoose';

export interface IRewardLedger extends Document {
  rewardId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: 'earned' | 'redeemed' | 'expired';
  points: number;
  source: 'registration' | 'profile_complete' | 'listing' | 'sale' | 'activity' | 'redemption';
  referenceId?: string;
  description: string;
  idempotencyKey?: string;
  createdAt: Date;
}

const rewardLedgerSchema = new Schema<IRewardLedger>(
  {
    rewardId: { type: Schema.Types.ObjectId, ref: 'Reward', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['earned', 'redeemed', 'expired'], required: true },
    points: { type: Number, required: true, min: 1 },
    source: {
      type: String,
      enum: ['registration', 'profile_complete', 'listing', 'sale', 'activity', 'redemption'],
      required: true,
    },
    referenceId: { type: String },
    description: { type: String, required: true },
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

rewardLedgerSchema.index({ userId: 1, createdAt: -1 });

export const RewardLedger = mongoose.model<IRewardLedger>('RewardLedger', rewardLedgerSchema);
