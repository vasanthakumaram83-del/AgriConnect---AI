import mongoose, { Document, Schema } from 'mongoose';

export interface IFarmerProfile extends Document {
  userId: mongoose.Types.ObjectId;
  state: string;
  district: string;
  village: string;
  farmingExperience: number;
  primaryCrops: string[];
  landSize?: string;
  profileComplete: boolean;
  verificationStatus: 'pending' | 'verified' | 'rejected';
  rating: number;
  totalSales: number;
  createdAt: Date;
  updatedAt: Date;
}

const farmerProfileSchema = new Schema<IFarmerProfile>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    village: { type: String, default: '', trim: true },
    farmingExperience: { type: Number, default: 0, min: 0 },
    primaryCrops: [{ type: String, trim: true }],
    landSize: { type: String, trim: true },
    profileComplete: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
    rating: { type: Number, default: 4.8, min: 0, max: 5 },
    totalSales: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

farmerProfileSchema.index({ state: 1, district: 1 });

export const FarmerProfile = mongoose.model<IFarmerProfile>('FarmerProfile', farmerProfileSchema);
