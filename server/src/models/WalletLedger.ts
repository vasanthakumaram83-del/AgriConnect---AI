import mongoose, { Document, Schema } from 'mongoose';

export interface IWalletLedger extends Document {
  walletId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  type: 'credit' | 'debit';
  amount: number;
  previousBalance: number;
  newBalance: number;
  description: string;
  referenceId: string;
  referenceType: 'payment' | 'transaction' | 'refund' | 'reward' | 'equipment_order' | 'demo_topup';
  status: 'pending' | 'completed' | 'failed';
  idempotencyKey?: string;
  createdAt: Date;
}

const walletLedgerSchema = new Schema<IWalletLedger>(
  {
    walletId: { type: Schema.Types.ObjectId, ref: 'Wallet', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true, min: 0 },
    previousBalance: { type: Number, required: true, min: 0 },
    newBalance: { type: Number, required: true, min: 0 },
    description: { type: String, required: true },
    referenceId: { type: String, required: true },
    referenceType: {
      type: String,
      enum: ['payment', 'transaction', 'refund', 'reward', 'equipment_order', 'demo_topup'],
      required: true,
    },
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
    idempotencyKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

walletLedgerSchema.index({ walletId: 1, createdAt: -1 });
walletLedgerSchema.index({ userId: 1, createdAt: -1 });

export const WalletLedger = mongoose.model<IWalletLedger>('WalletLedger', walletLedgerSchema);
