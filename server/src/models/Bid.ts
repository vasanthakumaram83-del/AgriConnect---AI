import mongoose, { Document, Schema } from 'mongoose';

export interface IBid extends Document {
  _id: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  buyerId: mongoose.Types.ObjectId;
  amount: number;
  quantity: number;
  message?: string;
  deliveryRequirement?: string;
  status: 'active' | 'outbid' | 'accepted' | 'rejected' | 'cancelled' | 'expired';
  previousBidId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const bidSchema = new Schema<IBid>(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    buyerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    amount: { type: Number, required: true, min: 1 },
    quantity: { type: Number, required: true, min: 1 },
    message: { type: String, trim: true, maxlength: 500 },
    deliveryRequirement: { type: String, trim: true, maxlength: 200 },
    status: {
      type: String,
      enum: ['active', 'outbid', 'accepted', 'rejected', 'cancelled', 'expired'],
      default: 'active',
    },
    previousBidId: { type: Schema.Types.ObjectId, ref: 'Bid' },
  },
  { timestamps: true }
);

bidSchema.index({ productId: 1, status: 1 });
bidSchema.index({ buyerId: 1, status: 1 });
bidSchema.index({ productId: 1, amount: -1 });

export const Bid = mongoose.model<IBid>('Bid', bidSchema);
