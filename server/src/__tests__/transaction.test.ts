import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../app';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Bid } from '../models/Bid';
import { Transaction } from '../models/Transaction';
import { Wallet } from '../models/Wallet';
import { WalletLedger } from '../models/WalletLedger';
import { Reward } from '../models/Reward';
import { RewardLedger } from '../models/RewardLedger';
import { Payment } from '../models/Payment';
import { Notification } from '../models/Notification';

describe('End-to-End Transaction Lifecycle & Role Access', () => {
  const app = createApp();

  let farmerId: mongoose.Types.ObjectId;
  let buyerId: mongoose.Types.ObjectId;
  let adminId: mongoose.Types.ObjectId;
  let otherBuyerId: mongoose.Types.ObjectId;

  let farmerToken: string;
  let buyerToken: string;
  let adminToken: string;
  let otherBuyerToken: string;

  let productId: string;
  let bidId: string;
  let secondBidId: string;
  let transactionId: string;
  let orderId: string;

  const uniqueSuffix = Date.now().toString().slice(-6);

  beforeAll(async () => {
    await connectDatabase();

    const [farmer, buyer, admin, otherBuyer] = await User.create([
      {
        name: 'Test Farmer TX',
        phone: `9111${uniqueSuffix}`,
        email: `farmer_tx_${uniqueSuffix}@test.local`,
        passwordHash: 'hashed_pw_123',
        role: 'farmer',
        isVerified: true,
        isActive: true,
      },
      {
        name: 'Test Buyer TX',
        phone: `9222${uniqueSuffix}`,
        email: `buyer_tx_${uniqueSuffix}@test.local`,
        passwordHash: 'hashed_pw_123',
        role: 'buyer',
        isVerified: true,
        isActive: true,
      },
      {
        name: 'Test Admin TX',
        phone: `9333${uniqueSuffix}`,
        email: `admin_tx_${uniqueSuffix}@test.local`,
        passwordHash: 'hashed_pw_123',
        role: 'admin',
        isVerified: true,
        isActive: true,
      },
      {
        name: 'Other Buyer TX',
        phone: `9444${uniqueSuffix}`,
        email: `other_buyer_${uniqueSuffix}@test.local`,
        passwordHash: 'hashed_pw_123',
        role: 'buyer',
        isVerified: true,
        isActive: true,
      },
    ]);

    farmerId = farmer._id as mongoose.Types.ObjectId;
    buyerId = buyer._id as mongoose.Types.ObjectId;
    adminId = admin._id as mongoose.Types.ObjectId;
    otherBuyerId = otherBuyer._id as mongoose.Types.ObjectId;

    await Wallet.create({ userId: buyerId, balance: 50000 });
    await Reward.create({ userId: farmerId, totalPoints: 0, availablePoints: 0 });

    farmerToken = jwt.sign({ userId: farmerId.toString(), role: 'farmer' }, env.jwtSecret, { expiresIn: '1h' });
    buyerToken = jwt.sign({ userId: buyerId.toString(), role: 'buyer' }, env.jwtSecret, { expiresIn: '1h' });
    adminToken = jwt.sign({ userId: adminId.toString(), role: 'admin' }, env.jwtSecret, { expiresIn: '1h' });
    otherBuyerToken = jwt.sign({ userId: otherBuyerId.toString(), role: 'buyer' }, env.jwtSecret, { expiresIn: '1h' });
  }, 30000);

  afterAll(async () => {
    if (productId) {
      await Bid.deleteMany({ productId });
      await Product.deleteOne({ _id: productId });
    }
    if (transactionId) {
      await Transaction.deleteOne({ _id: transactionId });
    }
    const userIds = [farmerId, buyerId, adminId, otherBuyerId].filter(Boolean);
    await WalletLedger.deleteMany({ userId: { $in: userIds } });
    await Wallet.deleteMany({ userId: { $in: userIds } });
    await RewardLedger.deleteMany({ userId: { $in: userIds } });
    await Reward.deleteMany({ userId: { $in: userIds } });
    await Payment.deleteMany({ userId: { $in: userIds } });
    await Notification.deleteMany({ userId: { $in: userIds } });
    await User.deleteMany({ _id: { $in: userIds } });
    await mongoose.connection.close();
  }, 30000);

  it('creates a product listing and accepts two competing bids', async () => {
    const prodRes = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        title: `Test Organic Tomato ${uniqueSuffix}`,
        category: 'Tomato',
        quantity: 100,
        quantityUnit: 'kg',
        qualityGrade: 'A',
        harvestDate: new Date().toISOString(),
        location: 'Sagara',
        state: 'Karnataka',
        expectedPrice: 45,
        minimumPrice: 30,
      });

    expect(prodRes.status).toBe(201);
    productId = prodRes.body.data._id;

    const bid1Res = await request(app)
      .post('/api/bids')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ productId, amount: 40, quantity: 100, message: 'Ready for pickup' });

    expect(bid1Res.status).toBe(201);
    bidId = bid1Res.body.data._id || bid1Res.body.data.bid._id;

    const bid2Res = await request(app)
      .post('/api/bids')
      .set('Authorization', `Bearer ${otherBuyerToken}`)
      .send({ productId, amount: 42, quantity: 100, message: 'Higher offer' });

    expect(bid2Res.status).toBe(201);
    secondBidId = bid2Res.body.data._id || bid2Res.body.data.bid._id;
  });

  it('atomically accepts a bid, creates Transaction with orderId, and prevents duplicate acceptance', async () => {
    const acceptRes = await request(app)
      .patch(`/api/bids/${bidId}/accept`)
      .set('Authorization', `Bearer ${farmerToken}`);

    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.success).toBe(true);
    const tx = acceptRes.body.data.transaction;
    expect(tx).toBeDefined();
    expect(tx.orderId).toMatch(/^ORD-/);
    expect(tx.orderStatus).toBe('payment_pending');
    expect(tx.paymentStatus).toBe('pending');
    expect(Array.isArray(tx.statusHistory)).toBe(true);
    expect(tx.statusHistory.length).toBeGreaterThanOrEqual(1);

    transactionId = tx._id;
    orderId = tx.orderId;

    // Duplicate acceptance on same bid or competing bid must fail
    const dupRes = await request(app)
      .patch(`/api/bids/${secondBidId}/accept`)
      .set('Authorization', `Bearer ${farmerToken}`);

    expect(dupRes.status).toBeGreaterThanOrEqual(400);
    expect(dupRes.body.success).toBe(false);
  });

  it('denies receipt before payment and enforces role-based access', async () => {
    const receiptBeforePay = await request(app)
      .get(`/api/transactions/${transactionId}/receipt`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(receiptBeforePay.status).toBe(400);

    // Other buyer must not see this transaction
    const otherAccess = await request(app)
      .get(`/api/transactions/${transactionId}`)
      .set('Authorization', `Bearer ${otherBuyerToken}`);
    expect(otherAccess.status).toBe(403);

    // Farmer must not access admin transactions endpoint
    const farmerAdminRes = await request(app)
      .get('/api/transactions/admin')
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(farmerAdminRes.status).toBe(403);
  });

  it('completes buyer wallet payment, issues receipt, tracks delivery, and settles via admin', async () => {
    // 1. Buyer pays via wallet
    const payRes = await request(app)
      .post(`/api/transactions/${transactionId}/pay`)
      .set('Authorization', `Bearer ${buyerToken}`);

    expect(payRes.status).toBe(200);
    expect(payRes.body.data.paymentStatus).toBe('paid');
    expect(payRes.body.data.orderStatus).toBe('order_confirmed');
    expect(payRes.body.data.receiptNumber).toBeDefined();

    // 2. Receipt is now available
    const receiptRes = await request(app)
      .get(`/api/transactions/${transactionId}/receipt`)
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(receiptRes.status).toBe(200);
    expect(receiptRes.body.data.orderId).toBe(orderId);
    expect(receiptRes.body.data.paymentStatus).toBe('paid');

    // 3. Farmer marks ready_for_pickup, then in_transit
    const readyRes = await request(app)
      .patch(`/api/transactions/${transactionId}/delivery-status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'ready_for_pickup', notes: 'Packed in crates' });
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.data.orderStatus).toBe('ready_for_pickup');

    const transitRes = await request(app)
      .patch(`/api/transactions/${transactionId}/delivery-status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'in_transit', notes: 'Dispatched via truck' });
    expect(transitRes.status).toBe(200);
    expect(transitRes.body.data.orderStatus).toBe('in_transit');

    // 4. Buyer confirms delivery -> orderStatus becomes completed
    const deliveredRes = await request(app)
      .patch(`/api/transactions/${transactionId}/delivery-status`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ status: 'delivered', notes: 'Received in good condition' });
    expect(deliveredRes.status).toBe(200);
    expect(deliveredRes.body.data.orderStatus).toBe('completed');
    expect(deliveredRes.body.data.deliveryConfirmedByBuyer).toBe(true);

    // 5. Admin updates settlement
    const settleRes = await request(app)
      .patch(`/api/transactions/${transactionId}/settlement`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        settlementStatus: 'settled',
        settlementReference: `UTR-TEST-${uniqueSuffix}`,
        settlementNotes: 'Settled to farmer bank',
      });
    expect(settleRes.status).toBe(200);
    expect(settleRes.body.data.settlementStatus).toBe('settled');

    // 6. Filtered list query works for farmer & admin
    const listRes = await request(app)
      .get(`/api/transactions?paymentStatus=paid&search=${encodeURIComponent(orderId)}`)
      .set('Authorization', `Bearer ${farmerToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.length).toBe(1);
    expect(listRes.body.data[0].orderId).toBe(orderId);

    const adminListRes = await request(app)
      .get(`/api/transactions/admin?paymentStatus=paid&search=${encodeURIComponent(orderId)}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminListRes.status).toBe(200);
    expect(adminListRes.body.data.transactions.length).toBe(1);
    expect(adminListRes.body.data.transactions[0].orderId).toBe(orderId);

    // 7. Farmer can also mark order completed after settlement
    const farmerCompleteRes = await request(app)
      .patch(`/api/transactions/${transactionId}/delivery-status`)
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ status: 'completed', notes: 'Farmer confirmed completion after settlement' });
    expect(farmerCompleteRes.status).toBe(200);
    expect(farmerCompleteRes.body.data.orderStatus).toBe('completed');
  });

  it('enforces admin-only authority to add, update, and delete equipment', async () => {
    const farmerAttempt = await request(app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({
        name: 'Unauthorized Sprayer',
        category: 'sprayers',
        description: 'Should fail',
        price: 2500,
        seller: 'Test',
        brand: 'TestBrand',
      });
    expect(farmerAttempt.status).toBe(403);

    const createRes = await request(app)
      .post('/api/equipment')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Admin Added Sprayer ${uniqueSuffix}`,
        category: 'sprayers',
        description: '16L battery sprayer',
        price: 4200,
        discountedPrice: 3600,
        seller: 'AgriConnect Direct',
        brand: 'KisanKraft',
        stockQuantity: 25,
      });
    expect(createRes.status).toBe(201);
    const eqId = createRes.body.data._id;

    const patchRes = await request(app)
      .patch(`/api/equipment/${eqId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ inStock: false });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.inStock).toBe(false);

    const delRes = await request(app)
      .delete(`/api/equipment/${eqId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);
  });
});
