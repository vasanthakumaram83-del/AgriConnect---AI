import mongoose, { Document, Schema } from 'mongoose';

export type OrderStatus =
  | 'bid_accepted'
  | 'payment_pending'
  | 'payment_completed'
  | 'order_confirmed'
  | 'ready_for_pickup'
  | 'in_transit'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'refunded';

export type DeliveryStatus = 'pending' | 'ready_for_pickup' | 'in_transit' | 'delivered' | 'cancelled';
export type SettlementStatus = 'pending' | 'processing' | 'settled' | 'failed';

export interface IStatusHistoryEntry {
  status: string;
  actorRole: 'farmer' | 'buyer' | 'admin' | 'system';
  note?: string;
  timestamp: Date;
}

export interface ITransaction extends Document {
  _id: mongoose.Types.ObjectId;
  orderId: string;
  transactionNumber: string;
  receiptNumber?: string;
  productId: mongoose.Types.ObjectId;
  farmerId: mongoose.Types.ObjectId;
  buyerId: mongoose.Types.ObjectId;
  bidId: mongoose.Types.ObjectId;
  agreedPrice: number;
  quantity: number;
  totalAmount: number;
  platformFee: number;
  farmerAmount: number;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'disputed';
  orderStatus: OrderStatus;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentMethod?: 'wallet' | 'razorpay' | 'razorpay_sandbox_sim';
  paymentOrderId?: string;
  paymentReference?: string;
  paymentVerifiedAt?: Date;
  paymentDeadline?: Date;
  deliveryStatus: DeliveryStatus;
  dispatchedAt?: Date;
  deliveredAt?: Date;
  deliveryConfirmedByBuyer: boolean;
  deliveryNotes?: string;
  settlementStatus: SettlementStatus;
  settlementReference?: string;
  settledAt?: Date;
  settlementNotes?: string;
  refundStatus: 'none' | 'requested' | 'refunded';
  refundReference?: string;
  refundedAt?: Date;
  statusHistory: IStatusHistoryEntry[];
  isDemo: boolean;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

function generateCode(prefix: string): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}-${datePart}-${rand}`;
}

const statusHistorySchema = new Schema<IStatusHistoryEntry>(
  {
    status: { type: String, required: true },
    actorRole: { type: String, enum: ['farmer', 'buyer', 'admin', 'system'], default: 'system' },
    note: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const transactionSchema = new Schema<ITransaction>(
  {
    orderId: { type: String, unique: true, default: () => generateCode('ORD') },
    transactionNumber: { type: String, unique: true, default: () => generateCode('TXN') },
    receiptNumber: { type: String },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    farmerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    buyerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    bidId: { type: Schema.Types.ObjectId, ref: 'Bid', required: true, unique: true },
    agreedPrice: { type: Number, required: true, min: 1 },
    quantity: { type: Number, required: true, min: 1 },
    totalAmount: { type: Number, required: true, min: 1 },
    platformFee: { type: Number, required: true, min: 0 },
    farmerAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled', 'disputed'],
      default: 'confirmed',
    },
    orderStatus: {
      type: String,
      enum: [
        'bid_accepted',
        'payment_pending',
        'payment_completed',
        'order_confirmed',
        'ready_for_pickup',
        'in_transit',
        'delivered',
        'completed',
        'cancelled',
        'refunded',
      ],
      default: 'payment_pending',
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: ['wallet', 'razorpay', 'razorpay_sandbox_sim'],
    },
    paymentOrderId: { type: String },
    paymentReference: { type: String },
    paymentVerifiedAt: { type: Date },
    paymentDeadline: { type: Date },
    deliveryStatus: {
      type: String,
      enum: ['pending', 'ready_for_pickup', 'in_transit', 'delivered', 'cancelled'],
      default: 'pending',
    },
    dispatchedAt: { type: Date },
    deliveredAt: { type: Date },
    deliveryConfirmedByBuyer: { type: Boolean, default: false },
    deliveryNotes: { type: String },
    settlementStatus: {
      type: String,
      enum: ['pending', 'processing', 'settled', 'failed'],
      default: 'pending',
    },
    settlementReference: { type: String },
    settledAt: { type: Date },
    settlementNotes: { type: String },
    refundStatus: {
      type: String,
      enum: ['none', 'requested', 'refunded'],
      default: 'none',
    },
    refundReference: { type: String },
    refundedAt: { type: Date },
    statusHistory: { type: [statusHistorySchema], default: [] },
    isDemo: { type: Boolean, default: false },
    completedAt: { type: Date },
  },
  { timestamps: true }
);

transactionSchema.index({ farmerId: 1, createdAt: -1 });
transactionSchema.index({ buyerId: 1, createdAt: -1 });
transactionSchema.index({ orderStatus: 1, paymentStatus: 1, settlementStatus: 1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', transactionSchema);
