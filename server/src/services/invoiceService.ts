import PDFDocument from 'pdfkit';
import mongoose from 'mongoose';
import { Invoice, IInvoice } from '../models/Invoice';
import { Transaction } from '../models/Transaction';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { FarmerProfile } from '../models/FarmerProfile';
import { BuyerProfile } from '../models/BuyerProfile';
import { ForbiddenError, NotFoundError } from '../utils/errors';

export async function generateInvoiceForTransaction(transactionId: string | mongoose.Types.ObjectId): Promise<IInvoice> {
  const existing = await Invoice.findOne({ transactionId });
  if (existing) return existing;

  const txn = await Transaction.findById(transactionId).lean();
  if (!txn) {
    throw new NotFoundError('Transaction not found for invoice generation');
  }

  const [product, farmerUser, buyerUser, farmerProfile, buyerProfile] = await Promise.all([
    Product.findById(txn.productId).lean(),
    User.findById(txn.farmerId).select('name phone').lean(),
    User.findById(txn.buyerId).select('name phone').lean(),
    FarmerProfile.findOne({ userId: txn.farmerId }).lean(),
    BuyerProfile.findOne({ userId: txn.buyerId }).lean(),
  ]);

  const subtotal = Math.round(txn.agreedPrice * txn.quantity * 100) / 100;
  const taxAmount = 0; // No tax applied unless explicitly configured
  const discountAmount = 0;
  const totalAmount = txn.totalAmount;

  try {
    const invoice = await Invoice.create({
      transactionId: txn._id,
      orderId: txn.orderId,
      transactionNumber: txn.transactionNumber,
      farmerId: txn.farmerId,
      buyerId: txn.buyerId,
      productId: txn.productId,
      invoiceDate: txn.createdAt || new Date(),
      farmerDetails: {
        name: farmerUser?.name || 'Registered Farmer',
        phone: farmerUser?.phone,
        location: product?.location || farmerProfile?.village || '',
        state: product?.state || farmerProfile?.state || '',
        district: product?.district || farmerProfile?.district || '',
      },
      buyerDetails: {
        name: buyerUser?.name || 'Registered Buyer',
        phone: buyerUser?.phone,
        companyName: buyerProfile?.companyName,
        businessType: buyerProfile?.businessType,
        address: buyerProfile?.address,
        gstNumber: buyerProfile?.gstNumber,
      },
      itemDetails: {
        cropName: product?.title || product?.category || 'Agricultural Produce',
        category: product?.category || 'Produce',
        qualityGrade: product?.qualityGrade || 'A',
        quantity: txn.quantity,
        unit: product?.quantityUnit || 'kg',
        pricePerUnit: txn.agreedPrice,
      },
      subtotal,
      platformFee: txn.platformFee || 0,
      farmerNetAmount: txn.farmerAmount || subtotal,
      taxAmount,
      discountAmount,
      totalAmount,
      paymentStatus: txn.paymentStatus,
      transactionStatus: txn.orderStatus,
    });
    return invoice;
  } catch (err: unknown) {
    // Handle concurrent duplicate-key race safely by returning the existing invoice
    const code = (err as { code?: number })?.code;
    if (code === 11000) {
      const concurrent = await Invoice.findOne({ transactionId });
      if (concurrent) return concurrent;
    }
    throw err;
  }
}

export async function syncInvoiceStatus(
  transactionId: string | mongoose.Types.ObjectId,
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded',
  transactionStatus: string
): Promise<void> {
  await Invoice.findOneAndUpdate(
    { transactionId },
    { $set: { paymentStatus, transactionStatus } }
  );
}

export async function getInvoiceById(invoiceId: string, userId: string, role: string): Promise<IInvoice> {
  const invoice = await Invoice.findById(invoiceId);
  if (!invoice) throw new NotFoundError('Invoice not found');
  if (
    role !== 'admin' &&
    invoice.farmerId.toString() !== userId &&
    invoice.buyerId.toString() !== userId
  ) {
    throw new ForbiddenError('You do not have permission to view this invoice');
  }
  return invoice;
}

export async function getInvoiceByTransactionId(transactionId: string, userId: string, role: string): Promise<IInvoice> {
  const txn = await Transaction.findById(transactionId).lean();
  if (!txn) throw new NotFoundError('Transaction not found');
  if (
    role !== 'admin' &&
    txn.farmerId.toString() !== userId &&
    txn.buyerId.toString() !== userId
  ) {
    throw new ForbiddenError('You do not have permission to view this invoice');
  }
  return generateInvoiceForTransaction(txn._id);
}

export async function listInvoicesForUser(
  userId: string,
  role: string,
  filters: {
    search?: string;
    paymentStatus?: string;
    transactionStatus?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
  }
) {
  const query: Record<string, unknown> = {};
  if (role === 'buyer') query.buyerId = userId;
  else if (role === 'farmer') query.farmerId = userId;

  if (filters.paymentStatus && filters.paymentStatus !== 'all') {
    query.paymentStatus = filters.paymentStatus;
  }
  if (filters.transactionStatus && filters.transactionStatus !== 'all') {
    query.transactionStatus = filters.transactionStatus;
  }
  if (filters.dateFrom || filters.dateTo) {
    const df: Record<string, Date> = {};
    if (filters.dateFrom) df.$gte = new Date(filters.dateFrom);
    if (filters.dateTo) {
      const end = new Date(filters.dateTo);
      end.setHours(23, 59, 59, 999);
      df.$lte = end;
    }
    query.invoiceDate = df;
  }
  if (filters.search && filters.search.trim()) {
    const regex = new RegExp(filters.search.trim(), 'i');
    query.$or = [
      { invoiceNumber: regex },
      { orderId: regex },
      { transactionNumber: regex },
      { 'itemDetails.cropName': regex },
      { 'farmerDetails.name': regex },
      { 'buyerDetails.name': regex },
      { 'buyerDetails.companyName': regex },
    ];
  }

  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(filters.limit) || 15));
  const skip = (page - 1) * limit;

  const [invoices, total] = await Promise.all([
    Invoice.find(query).sort({ invoiceDate: -1 }).skip(skip).limit(limit).lean(),
    Invoice.countDocuments(query),
  ]);

  return {
    invoices,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function generateInvoicePdfBuffer(invoice: IInvoice): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    // Header Banner
    doc.rect(0, 0, doc.page.width, 92).fill('#1B4332');
    doc.fillColor('#FFFFFF').fontSize(22).font('Helvetica-Bold').text('AgriConnect AI', 45, 26);
    doc
      .fontSize(10)
      .font('Helvetica')
      .fillColor('#D8F3DC')
      .text('Intelligent Farmer-to-Market Direct Trading Platform', 45, 52);

    doc.fillColor('#FFFFFF').fontSize(16).font('Helvetica-Bold').text('TAX / TRADE INVOICE', 360, 28, { align: 'right', width: 190 });
    doc.fontSize(9.5).font('Helvetica').text(`Invoice #: ${invoice.invoiceNumber}`, 360, 50, { align: 'right', width: 190 });
    doc.text(`Date: ${new Date(invoice.invoiceDate).toLocaleDateString('en-IN')}`, 360, 64, { align: 'right', width: 190 });

    // Metadata Row
    doc.fillColor('#111827').fontSize(10).font('Helvetica-Bold').text('Transaction Reference', 45, 112);
    doc.font('Helvetica').fontSize(9.5).fillColor('#374151');
    doc.text(`Order ID: ${invoice.orderId}`, 45, 127);
    doc.text(`Transaction ID: ${invoice.transactionNumber}`, 45, 141);
    doc.text(`Order Status: ${invoice.transactionStatus.replace(/_/g, ' ').toUpperCase()}`, 45, 155);

    // Payment Status Badge
    const isPaid = invoice.paymentStatus === 'paid';
    const badgeColor = isPaid ? '#059669' : invoice.paymentStatus === 'refunded' ? '#7C3AED' : '#D97706';
    doc.roundedRect(435, 112, 115, 26, 5).fill(badgeColor);
    doc
      .fillColor('#FFFFFF')
      .fontSize(10)
      .font('Helvetica-Bold')
      .text(`PAYMENT: ${invoice.paymentStatus.toUpperCase()}`, 435, 120, { width: 115, align: 'center' });

    // Farmer & Buyer Boxes
    doc.roundedRect(45, 178, 245, 95, 6).stroke('#D1D5DB');
    doc.roundedRect(305, 178, 245, 95, 6).stroke('#D1D5DB');

    doc.fillColor('#1B4332').fontSize(10).font('Helvetica-Bold').text('SELLER (FARMER)', 57, 188);
    doc.fillColor('#111827').fontSize(10).font('Helvetica-Bold').text(invoice.farmerDetails.name, 57, 204);
    doc.fillColor('#4B5563').fontSize(9).font('Helvetica');
    if (invoice.farmerDetails.phone) doc.text(`Phone: ${invoice.farmerDetails.phone}`, 57, 220);
    doc.text(
      `Location: ${[invoice.farmerDetails.location, invoice.farmerDetails.district, invoice.farmerDetails.state].filter(Boolean).join(', ') || 'India'}`,
      57,
      234,
      { width: 220 }
    );

    doc.fillColor('#1D4ED8').fontSize(10).font('Helvetica-Bold').text('BUYER', 317, 188);
    doc.fillColor('#111827').fontSize(10).font('Helvetica-Bold').text(invoice.buyerDetails.companyName || invoice.buyerDetails.name, 317, 204);
    doc.fillColor('#4B5563').fontSize(9).font('Helvetica');
    doc.text(`Contact: ${invoice.buyerDetails.name}${invoice.buyerDetails.phone ? ` (${invoice.buyerDetails.phone})` : ''}`, 317, 220, { width: 220 });
    if (invoice.buyerDetails.address) doc.text(`Address: ${invoice.buyerDetails.address}`, 317, 234, { width: 220 });
    if (invoice.buyerDetails.gstNumber) doc.text(`GSTIN: ${invoice.buyerDetails.gstNumber}`, 317, 252);

    // Product Table Header
    const tableTop = 295;
    doc.rect(45, tableTop, 505, 24).fill('#ECFDF5');
    doc.fillColor('#1B4332').fontSize(9.5).font('Helvetica-Bold');
    doc.text('Crop / Produce', 55, tableTop + 7);
    doc.text('Grade', 245, tableTop + 7);
    doc.text('Quantity', 300, tableTop + 7);
    doc.text('Rate / Unit', 385, tableTop + 7);
    doc.text('Subtotal', 475, tableTop + 7, { width: 65, align: 'right' });

    // Product Table Row
    const rowTop = tableTop + 30;
    doc.fillColor('#111827').fontSize(9.5).font('Helvetica');
    doc.text(invoice.itemDetails.cropName, 55, rowTop, { width: 180 });
    doc.text(`Grade ${invoice.itemDetails.qualityGrade}`, 245, rowTop);
    doc.text(`${invoice.itemDetails.quantity} ${invoice.itemDetails.unit}`, 300, rowTop);
    doc.text(`INR ${invoice.itemDetails.pricePerUnit.toLocaleString('en-IN')}`, 385, rowTop);
    doc.font('Helvetica-Bold').text(`INR ${invoice.subtotal.toLocaleString('en-IN')}`, 475, rowTop, { width: 65, align: 'right' });
    doc.moveTo(45, rowTop + 26).lineTo(550, rowTop + 26).stroke('#E5E7EB');

    // Amount Calculation Summary
    const sumTop = rowTop + 44;
    const labelX = 340;
    const valX = 460;
    doc.font('Helvetica').fontSize(9.5).fillColor('#4B5563');
    doc.text('Subtotal:', labelX, sumTop);
    doc.text(`INR ${invoice.subtotal.toLocaleString('en-IN')}`, valX, sumTop, { width: 80, align: 'right' });

    doc.text('Applicable Taxes:', labelX, sumTop + 18);
    doc.text(`INR ${invoice.taxAmount.toLocaleString('en-IN')}`, valX, sumTop + 18, { width: 80, align: 'right' });

    doc.text('Discount:', labelX, sumTop + 36);
    doc.text(`- INR ${invoice.discountAmount.toLocaleString('en-IN')}`, valX, sumTop + 36, { width: 80, align: 'right' });

    doc.text('Platform Fee (1.5% in settlement):', labelX - 40, sumTop + 54);
    doc.text(`INR ${invoice.platformFee.toLocaleString('en-IN')}`, valX, sumTop + 54, { width: 80, align: 'right' });

    doc.rect(labelX - 45, sumTop + 74, 255, 28).fill('#1B4332');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11);
    doc.text('Final Total Amount:', labelX - 35, sumTop + 82);
    doc.text(`INR ${invoice.totalAmount.toLocaleString('en-IN')}`, valX - 10, sumTop + 82, { width: 90, align: 'right' });

    // Footer
    doc
      .fillColor('#6B7280')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        'This is a computer-generated invoice issued by AgriConnect AI on behalf of the direct farm-to-buyer transaction.',
        45,
        740,
        { align: 'center', width: 505 }
      );

    doc.end();
  });
}
