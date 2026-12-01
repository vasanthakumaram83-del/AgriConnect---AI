import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env';
import { Payment } from '../models/Payment';
import { creditWallet } from './walletService';
import { createNotification } from './notificationService';
import { BadRequestError, NotFoundError } from '../utils/errors';

function getRazorpayClient(): Razorpay | null {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) {
    return null;
  }
  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
}

export async function createPaymentOrder(userId: string, amountRupees: number) {
  if (!Number.isFinite(amountRupees) || amountRupees < 10 || amountRupees > 500000) {
    throw new BadRequestError('Amount must be between ₹10 and ₹5,00,000', 'INVALID_AMOUNT');
  }

  const amountPaise = Math.round(amountRupees * 100);
  const razorpay = getRazorpayClient();

  if (razorpay) {
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now()}`,
      notes: { userId },
    });

    await Payment.create({
      userId,
      orderId: order.id,
      amount: amountRupees,
      currency: 'INR',
      status: 'created',
      method: 'razorpay',
      isSimulated: false,
    });

    return {
      orderId: order.id,
      amount: amountPaise,
      amountRupees,
      currency: 'INR',
      keyId: env.razorpayKeyId,
      isSimulated: false,
    };
  }

  // Clearly labelled Razorpay Sandbox / Simulated Mode when test keys are not configured
  const simulatedOrderId = `order_sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  await Payment.create({
    userId,
    orderId: simulatedOrderId,
    amount: amountRupees,
    currency: 'INR',
    status: 'created',
    method: 'razorpay_sandbox_sim',
    isSimulated: true,
  });

  return {
    orderId: simulatedOrderId,
    amount: amountPaise,
    amountRupees,
    currency: 'INR',
    keyId: 'rzp_test_simulated_sandbox',
    isSimulated: true,
  };
}

export async function verifyAndCapturePayment(params: {
  userId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  const payment = await Payment.findOne({ orderId: params.razorpay_order_id });
  if (!payment) {
    throw new NotFoundError('Payment order not found');
  }

  if (payment.userId.toString() !== params.userId) {
    throw new BadRequestError('Order does not belong to current user');
  }

  if (payment.status === 'captured') {
    // Idempotent return
    return { payment, alreadyCaptured: true };
  }

  if (!payment.isSimulated) {
    if (!env.razorpayKeySecret) {
      throw new BadRequestError('Razorpay secret not configured on server');
    }
    const body = `${params.razorpay_order_id}|${params.razorpay_payment_id}`;
    const expectedSignature = crypto
      .createHmac('sha256', env.razorpayKeySecret)
      .update(body)
      .digest('hex');

    const sigBuf = Buffer.from(params.razorpay_signature);
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      payment.status = 'failed';
      await payment.save();
      throw new BadRequestError('Payment signature verification failed', 'INVALID_SIGNATURE');
    }
  } else {
    // Simulated sandbox mode only accepts simulated order IDs
    if (!params.razorpay_order_id.startsWith('order_sim_')) {
      throw new BadRequestError('Invalid simulated order ID');
    }
  }

  payment.paymentId = params.razorpay_payment_id || `pay_sim_${Date.now()}`;
  payment.razorpaySignature = params.razorpay_signature;
  payment.status = 'captured';
  await payment.save();

  const { wallet } = await creditWallet({
    userId: params.userId,
    amount: payment.amount,
    description: payment.isSimulated
      ? `Wallet top-up via Razorpay Sandbox Simulation (${payment.orderId})`
      : `Wallet top-up via Razorpay (${payment.paymentId})`,
    referenceId: payment._id.toString(),
    referenceType: payment.isSimulated ? 'demo_topup' : 'payment',
    idempotencyKey: `pay-credit-${payment.orderId}`,
  });

  await createNotification({
    userId: params.userId,
    type: 'payment_success',
    title: `Wallet Credited: ₹${payment.amount.toLocaleString('en-IN')}`,
    message: `₹${payment.amount.toLocaleString('en-IN')} has been added to your AgriConnect Buyer Wallet.`,
    data: { orderId: payment.orderId, amount: payment.amount, balance: wallet.balance },
    emailTemplate: 'payment_success',
    emailData: { Amount: `₹${payment.amount}`, OrderID: payment.orderId, 'New Balance': `₹${wallet.balance}` },
  });

  return { payment, wallet, alreadyCaptured: false };
}

export async function handleRazorpayWebhook(rawBody: string, signature: string) {
  if (!env.razorpayWebhookSecret) {
    throw new BadRequestError('Webhook secret not configured');
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSignature);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    throw new BadRequestError('Invalid webhook signature', 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = JSON.parse(rawBody) as {
    event: string;
    payload?: { payment?: { entity?: { id: string; order_id: string } } };
  };

  if (event.event === 'payment.captured') {
    const entity = event.payload?.payment?.entity;
    if (entity?.order_id) {
      const payment = await Payment.findOne({ orderId: entity.order_id });
      if (payment && payment.status !== 'captured') {
        payment.paymentId = entity.id;
        payment.status = 'captured';
        payment.webhookVerified = true;
        await payment.save();

        if (payment.transactionId) {
          const { Transaction } = await import('../models/Transaction');
          const { Product } = await import('../models/Product');
          const tx = await Transaction.findById(payment.transactionId);
          if (tx && tx.paymentStatus !== 'paid') {
            tx.paymentStatus = 'paid';
            tx.orderStatus = 'order_confirmed';
            tx.status = 'confirmed';
            tx.paymentMethod = 'razorpay';
            tx.paymentReference = entity.id;
            tx.paymentOrderId = payment.orderId;
            tx.paymentVerifiedAt = new Date();
            tx.receiptNumber = tx.receiptNumber || `RCPT-${tx.orderId}`;
            tx.statusHistory.push({
              status: 'payment_completed',
              actorRole: 'system',
              note: `Webhook verified payment (${entity.id})`,
              timestamp: new Date(),
            });
            await tx.save();
            await Product.findByIdAndUpdate(tx.productId, { $set: { status: 'sold' } });
          }
        } else {
          await creditWallet({
            userId: payment.userId,
            amount: payment.amount,
            description: `Wallet top-up via Razorpay Webhook (${entity.id})`,
            referenceId: payment._id.toString(),
            referenceType: 'payment',
            idempotencyKey: `pay-credit-${payment.orderId}`,
          });
        }
      }
    }
  }

  return { received: true };
}
