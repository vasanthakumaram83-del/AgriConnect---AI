import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as paymentService from '../services/paymentService';
import { Payment } from '../models/Payment';

export async function createOrder(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const order = await paymentService.createPaymentOrder(req.user!._id.toString(), Number(req.body.amount));
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

export async function verifyPayment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await paymentService.verifyAndCapturePayment({
      userId: req.user!._id.toString(),
      razorpay_order_id: req.body.razorpay_order_id,
      razorpay_payment_id: req.body.razorpay_payment_id,
      razorpay_signature: req.body.razorpay_signature,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function webhook(req: Request, res: Response, next: NextFunction) {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const rawBody = JSON.stringify(req.body);
    const result = await paymentService.handleRazorpayWebhook(rawBody, signature || '');
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getPaymentHistory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const payments = await Payment.find({ userId: req.user!._id }).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
}
