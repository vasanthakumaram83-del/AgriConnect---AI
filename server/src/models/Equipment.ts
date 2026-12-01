import mongoose, { Document, Schema } from 'mongoose';
import { EQUIPMENT_CATEGORIES } from '../utils/constants';

export interface IEquipment extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  category: (typeof EQUIPMENT_CATEGORIES)[number];
  description: string;
  price: number;
  discountedPrice: number;
  images: string[];
  seller: string;
  brand: string;
  isSponsoredOffer: boolean;
  sponsorTag?: string;
  inStock: boolean;
  stockQuantity: number;
  ratings: number;
  reviewCount: number;
  specifications: Record<string, string>;
  maxRewardPointsUsable: number;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const equipmentSchema = new Schema<IEquipment>(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: EQUIPMENT_CATEGORIES, required: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 1 },
    discountedPrice: { type: Number, required: true, min: 1 },
    images: [{ type: String }],
    seller: { type: String, required: true },
    brand: { type: String, required: true },
    isSponsoredOffer: { type: Boolean, default: false },
    sponsorTag: { type: String },
    inStock: { type: Boolean, default: true },
    stockQuantity: { type: Number, default: 50, min: 0 },
    ratings: { type: Number, default: 4.5, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    specifications: { type: Schema.Types.Mixed, default: {} },
    maxRewardPointsUsable: { type: Number, default: 200, min: 0 },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

equipmentSchema.index({ category: 1, inStock: 1 });

export const Equipment = mongoose.model<IEquipment>('Equipment', equipmentSchema);
