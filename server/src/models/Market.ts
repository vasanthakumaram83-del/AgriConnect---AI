import mongoose, { Document, Schema } from 'mongoose';

export interface IMarket extends Document {
  name: string;
  state: string;
  district: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const marketSchema = new Schema<IMarket>(
  {
    name: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true, index: true },
    district: { type: String, required: true, trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

marketSchema.index({ name: 1, state: 1 }, { unique: true });

export const Market = mongoose.model<IMarket>('Market', marketSchema);
