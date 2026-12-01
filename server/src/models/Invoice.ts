import mongoose, { Document, Schema } from 'mongoose';

export interface IInvoice extends Document {
  _id: mongoose.Types.ObjectId;
  invoiceNumber: string;
  transactionId: mongoose.Types.ObjectId;
  orderId: string;
  transactionNumber: string;
  farmerId: mongoose.Types.ObjectId;
  buyerId: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  invoiceDate: Date;
  farmerDetails: {
    name: string;
    phone?: string;
    location?: string;
    state?: string;
    district?: string;
  };
  buyerDetails: {
    name: string;
    phone?: string;
    companyName?: string;
    businessType?: string;
    address?: string;
    gstNumber?: string;
  };
  itemDetails: {
    cropName: string;
    category: string;
    qualityGrade: string;
    quantity: number;
    unit: string;
    pricePerUnit: number;
  };
  subtotal: number;
  platformFee: number;
  farmerNetAmount: number;
  taxAmount: number;
  discountAmount: number;
  totalAmount: number;
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  transactionStatus: string;
  createdAt: Date;
  updatedAt: Date;
}

function generateInvoiceNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `INV-${datePart}-${rand}`;
}

const invoiceSchema = new Schema<IInvoice>(
  {
    invoiceNumber: { type: String, unique: true, default: generateInvoiceNumber },
    transactionId: { type: Schema.Types.ObjectId, ref: 'Transaction', required: true, unique: true },
    orderId: { type: String, required: true },
    transactionNumber: { type: String, required: true },
    farmerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    buyerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    invoiceDate: { type: Date, default: Date.now },
    farmerDetails: {
      name: { type: String, required: true },
      phone: { type: String },
      location: { type: String },
      state: { type: String },
      district: { type: String },
    },
    buyerDetails: {
      name: { type: String, required: true },
      phone: { type: String },
      companyName: { type: String },
      businessType: { type: String },
      address: { type: String },
      gstNumber: { type: String },
    },
    itemDetails: {
      cropName: { type: String, required: true },
      category: { type: String, required: true },
      qualityGrade: { type: String, default: 'A' },
      quantity: { type: Number, required: true, min: 1 },
      unit: { type: String, default: 'kg' },
      pricePerUnit: { type: Number, required: true, min: 1 },
    },
    subtotal: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, default: 0, min: 0 },
    farmerNetAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    transactionStatus: { type: String, default: 'payment_pending' },
  },
  { timestamps: true }
);

invoiceSchema.index({ farmerId: 1, invoiceDate: -1 });
invoiceSchema.index({ buyerId: 1, invoiceDate: -1 });
invoiceSchema.index({ paymentStatus: 1, invoiceDate: -1 });

export const Invoice = mongoose.model<IInvoice>('Invoice', invoiceSchema);
