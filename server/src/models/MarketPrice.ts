import mongoose, { Document, Schema } from 'mongoose';

export interface IMarketPrice extends Document {
  crop: string;
  cropCategory: string;
  market: string;
  state: string;
  district: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: string;
  arrivals?: number; // quintals
  demandIndex: number; // 1-100
  date: Date;
  source: string;
  isSampleData: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const marketPriceSchema = new Schema<IMarketPrice>(
  {
    crop: { type: String, required: true, trim: true, index: true },
    cropCategory: { type: String, default: 'Vegetable', trim: true },
    market: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    district: { type: String, required: true, trim: true },
    minPrice: { type: Number, required: true, min: 0 },
    maxPrice: { type: Number, required: true, min: 0 },
    modalPrice: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'kg' },
    arrivals: { type: Number, default: 0, min: 0 },
    demandIndex: { type: Number, default: 70, min: 0, max: 100 },
    date: { type: Date, required: true, index: true },
    source: { type: String, default: 'Agmarknet Sample Dataset' },
    isSampleData: { type: Boolean, default: true },
  },
  { timestamps: true }
);

marketPriceSchema.index({ crop: 1, state: 1, date: -1 });
marketPriceSchema.index({ crop: 1, market: 1, date: -1 });
marketPriceSchema.index({ date: -1 });

export const MarketPrice = mongoose.model<IMarketPrice>('MarketPrice', marketPriceSchema);
