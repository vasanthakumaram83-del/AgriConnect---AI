import mongoose, { Document, Schema } from 'mongoose';
import { BUYER_TYPES } from '../utils/constants';

export interface IBuyerProfile extends Document {
  userId: mongoose.Types.ObjectId;
  companyName: string;
  businessType: (typeof BUYER_TYPES)[number];
  address: string;
  state?: string;
  district?: string;
  gstNumber?: string;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  rating: number;
  totalPurchases: number;
  createdAt: Date;
  updatedAt: Date;
}

const buyerProfileSchema = new Schema<IBuyerProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    companyName: { type: String, required: true, trim: true },
    businessType: { type: String, enum: BUYER_TYPES, required: true },
    address: { type: String, required: true, trim: true },
    state: { type: String, trim: true },
    district: { type: String, trim: true },
    gstNumber: { type: String, trim: true },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'verified', // Verified for immediate bidding in demo; admin can moderate
    },
    rating: { type: Number, default: 4.9, min: 0, max: 5 },
    totalPurchases: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const BuyerProfile = mongoose.model<IBuyerProfile>('BuyerProfile', buyerProfileSchema);
