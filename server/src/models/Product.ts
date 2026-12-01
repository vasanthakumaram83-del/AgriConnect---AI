import mongoose, { Document, Schema } from 'mongoose';
import { CROP_CATEGORIES, PRODUCT_STATUSES, QUALITY_GRADES, QUANTITY_UNITS } from '../utils/constants';

export interface IProduct extends Document {
  _id: mongoose.Types.ObjectId;
  farmerId: mongoose.Types.ObjectId;
  title: string;
  category: (typeof CROP_CATEGORIES)[number];
  description: string;
  quantity: number;
  quantityUnit: (typeof QUANTITY_UNITS)[number];
  qualityGrade: (typeof QUALITY_GRADES)[number];
  harvestDate: Date;
  location: string;
  state: string;
  district: string;
  latitude?: number;
  longitude?: number;
  images: string[];
  expectedPrice: number;
  minimumPrice: number;
  currentHighestBid: number;
  highestBidderId?: mongoose.Types.ObjectId;
  totalBids: number;
  status: (typeof PRODUCT_STATUSES)[number];
  expiresAt: Date;
  isDemo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    farmerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    category: { type: String, enum: CROP_CATEGORIES, required: true },
    description: { type: String, default: '', trim: true, maxlength: 2000 },
    quantity: { type: Number, required: true, min: 1 },
    quantityUnit: { type: String, enum: QUANTITY_UNITS, default: 'kg' },
    qualityGrade: { type: String, enum: QUALITY_GRADES, default: 'A' },
    harvestDate: { type: Date, required: true },
    location: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    district: { type: String, default: '', trim: true },
    latitude: { type: Number },
    longitude: { type: Number },
    images: [{ type: String }],
    expectedPrice: { type: Number, required: true, min: 1 },
    minimumPrice: { type: Number, required: true, min: 1 },
    currentHighestBid: { type: Number, default: 0, min: 0 },
    highestBidderId: { type: Schema.Types.ObjectId, ref: 'User' },
    totalBids: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: PRODUCT_STATUSES, default: 'active' },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

productSchema.index({ farmerId: 1, status: 1 });
productSchema.index({ status: 1, category: 1, state: 1 });
productSchema.index({ currentHighestBid: -1, createdAt: -1 });
productSchema.index({ title: 'text', description: 'text', category: 'text', location: 'text' });

export const Product = mongoose.model<IProduct>('Product', productSchema);
