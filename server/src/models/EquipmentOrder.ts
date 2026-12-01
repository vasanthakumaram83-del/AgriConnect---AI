import mongoose, { Document, Schema } from 'mongoose';

export interface IEquipmentOrder extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  items: Array<{
    equipmentId: mongoose.Types.ObjectId;
    name: string;
    quantity: number;
    price: number;
  }>;
  totalAmount: number;
  rewardPointsUsed: number;
  rewardDiscount: number;
  finalAmount: number;
  shippingAddress: string;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  paymentStatus: 'pending' | 'paid' | 'cod';
  trackingNumber: string;
  createdAt: Date;
  updatedAt: Date;
}

const equipmentOrderSchema = new Schema<IEquipmentOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    items: [
      {
        equipmentId: { type: Schema.Types.ObjectId, ref: 'Equipment', required: true },
        name: { type: String, required: true },
        quantity: { type: Number, required: true, min: 1 },
        price: { type: Number, required: true, min: 0 },
      },
    ],
    totalAmount: { type: Number, required: true, min: 0 },
    rewardPointsUsed: { type: Number, default: 0, min: 0 },
    rewardDiscount: { type: Number, default: 0, min: 0 },
    finalAmount: { type: Number, required: true, min: 0 },
    shippingAddress: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
      default: 'confirmed',
    },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'cod'], default: 'cod' },
    trackingNumber: { type: String, required: true },
  },
  { timestamps: true }
);

equipmentOrderSchema.index({ userId: 1, createdAt: -1 });

export const EquipmentOrder = mongoose.model<IEquipmentOrder>('EquipmentOrder', equipmentOrderSchema);
