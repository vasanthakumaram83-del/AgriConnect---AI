import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../app';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Bid } from '../models/Bid';
import { Transaction } from '../models/Transaction';
import { Invoice } from '../models/Invoice';
import { generateInvoiceForTransaction } from '../services/invoiceService';

describe('Automated Invoice Generation & Admin Transaction Reporting', () => {
  const app = createApp();
  let farmerToken = '';
  let buyerToken = '';
  let otherBuyerToken = '';
  let adminToken = '';
  let farmerId = '';
  let buyerId = '';
  let otherBuyerId = '';
  let adminId = '';
  let productId = '';
  let bidId = '';
  let transactionId = '';
  let invoiceId = '';

  beforeAll(async () => {
    await connectDatabase();
    const suffix = Date.now().toString().slice(-6);

    const [farmer, buyer, otherBuyer, admin] = await User.create([
      {
        name: 'Invoice Test Farmer',
        phone: `9611${suffix}`,
        passwordHash: 'TestPass123!',
        role: 'farmer',
        isVerified: true,
        isPhoneVerified: true,
      },
      {
        name: 'Invoice Test Buyer',
        phone: `9622${suffix}`,
        passwordHash: 'TestPass123!',
        role: 'buyer',
        isVerified: true,
        isPhoneVerified: true,
      },
      {
        name: 'Unauthorized Other Buyer',
        phone: `9633${suffix}`,
        passwordHash: 'TestPass123!',
        role: 'buyer',
        isVerified: true,
        isPhoneVerified: true,
      },
      {
        name: 'Invoice Test Admin',
        phone: `9644${suffix}`,
        passwordHash: 'TestPass123!',
        role: 'admin',
        isVerified: true,
        isPhoneVerified: true,
      },
    ]);

    farmerId = farmer._id.toString();
    buyerId = buyer._id.toString();
    otherBuyerId = otherBuyer._id.toString();
    adminId = admin._id.toString();

    farmerToken = jwt.sign({ userId: farmerId, role: 'farmer' }, env.jwtSecret, { expiresIn: '1h' });
    buyerToken = jwt.sign({ userId: buyerId, role: 'buyer' }, env.jwtSecret, { expiresIn: '1h' });
    otherBuyerToken = jwt.sign({ userId: otherBuyerId, role: 'buyer' }, env.jwtSecret, { expiresIn: '1h' });
    adminToken = jwt.sign({ userId: adminId, role: 'admin' }, env.jwtSecret, { expiresIn: '1h' });
  }, 30000);

  afterAll(async () => {
    if (transactionId) {
      await Invoice.deleteMany({ transactionId });
      await Transaction.findByIdAndDelete(transactionId);
    }
    if (bidId) await Bid.findByIdAndDelete(bidId);
    if (productId) await Product.findByIdAndDelete(productId);
    await User.deleteMany({ _id: { $in: [farmerId, buyerId, otherBuyerId, adminId].filter(Boolean) } });
    await mongoose.connection.close();
  });

  it('automatically generates a unique invoice when farmer accepts a buyer bid', async () => {
    // 1. Farmer lists crop
    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        title: 'Organic Sona Masoori Rice',
        category: 'Rice',
        quantity: 200,
        quantityUnit: 'kg',
        qualityGrade: 'A',
        harvestDate: new Date().toISOString(),
        location: 'Mysuru, Karnataka',
        state: 'Karnataka',
        district: 'Mysuru',
        expectedPrice: 60,
        minimumPrice: 50,
      });
    expect(prodRes.status).toBe(201);
    productId = prodRes.body.data._id;

    // 2. Buyer places bid
    const bidRes = await request(app)
      .post('/api/bids')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ productId, amount: 58, quantity: 200 });
    expect(bidRes.status).toBe(201);
    bidId = bidRes.body.data._id || bidRes.body.data.bid?._id;

    // 3. Farmer accepts bid -> Transaction & Invoice created automatically
    const acceptRes = await request(app)
      .patch(`/api/bids/${bidId}/accept`)
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(acceptRes.status).toBe(200);

    transactionId = acceptRes.body.data.transaction._id;
    const invoice = acceptRes.body.data.invoice;
    expect(invoice).toBeDefined();
    expect(invoice.invoiceNumber).toMatch(/^INV-/);
    expect(invoice.subtotal).toBe(11600);
    expect(invoice.totalAmount).toBe(11600);
    expect(invoice.taxAmount).toBe(0);
    invoiceId = invoice._id;
  });

  it('prevents duplicate invoices for the same transaction', async () => {
    const secondCall = await generateInvoiceForTransaction(transactionId);
    expect(secondCall._id.toString()).toBe(invoiceId);
    const count = await Invoice.countDocuments({ transactionId });
    expect(count).toBe(1);
  });

  it('enforces role-based security and serves PDF invoice to authorized buyer, farmer, and admin', async () => {
    // Unauthorized buyer cannot view invoice
    const forbiddenRes = await request(app)
      .get(`/api/invoices/${invoiceId}`)
      .set('Authorization', `Bearer ${otherBuyerToken}`);
    expect(forbiddenRes.status).toBe(403);

    // Authorized buyer can list & download PDF
    const buyerList = await request(app)
      .get('/api/invoices')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(buyerList.status).toBe(200);
    expect(buyerList.body.data.invoices.some((i: { _id: string }) => i._id === invoiceId)).toBe(true);

    const pdfRes = await request(app)
      .get(`/api/invoices/${invoiceId}/pdf`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // Authorized farmer can view invoice
    const farmerList = await request(app)
      .get('/api/invoices')
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(farmerList.status).toBe(200);
    expect(farmerList.body.data.invoices.some((i: { _id: string }) => i._id === invoiceId)).toBe(true);
  });

  it('generates real-time Admin transaction reports and exports PDF, Excel, and CSV', async () => {
    // Non-admin blocked
    const nonAdmin = await request(app)
      .get('/api/invoices/admin/reports')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(nonAdmin.status).toBe(403);

    // Admin report JSON
    const reportRes = await request(app)
      .get('/api/invoices/admin/reports?preset=all&crop=Rice')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.summary.totalCount).toBeGreaterThanOrEqual(1);
    expect(reportRes.body.data.summary.totalValue).toBeGreaterThanOrEqual(11600);

    // CSV export
    const csvRes = await request(app)
      .get('/api/invoices/admin/reports/export?format=csv&crop=Rice')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('Invoice Number');

    // Excel export
    const xlsxRes = await request(app)
      .get('/api/invoices/admin/reports/export?format=xlsx&crop=Rice')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(xlsxRes.status).toBe(200);
    expect(xlsxRes.headers['content-type']).toContain('spreadsheetml.sheet');

    // PDF export
    const pdfRes = await request(app)
      .get('/api/invoices/admin/reports/export?format=pdf&crop=Rice')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');
  });
});
