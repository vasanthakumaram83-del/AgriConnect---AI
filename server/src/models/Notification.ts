import mongoose, { Document, Schema } from 'mongoose';

export interface INotification extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type:
    | 'bid_received'
    | 'bid_accepted'
    | 'bid_rejected'
    | 'outbid'
    | 'listing_expired'
    | 'payment_success'
    | 'payment_failed'
    | 'reward_earned'
    | 'low_balance'
    | 'order_confirmed'
    | 'system';
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  emailStatus?: 'not_configured' | 'sent' | 'failed';
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: [
        'bid_received',
        'bid_accepted',
        'bid_rejected',
        'outbid',
        'listing_expired',
        'payment_success',
        'payment_failed',
        'reward_earned',
        'low_balance',
        'order_confirmed',
        'system',
      ],
      required: true,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    data: { type: Schema.Types.Mixed },
    isRead: { type: Boolean, default: false },
    emailStatus: { type: String, enum: ['not_configured', 'sent', 'failed'], default: 'not_configured' },
  },
  { timestamps: true }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
