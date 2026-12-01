import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as transactionService from '../services/transactionService';
import { OrderStatus, SettlementStatus } from '../models/Transaction';

export async function getMyTransactions(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const role = req.user!.role;
    const data = await transactionService.listTransactions(req.user!._id.toString(), role, {
      search: req.query.search as string | undefined,
      paymentStatus: req.query.paymentStatus as string | undefined,
      orderStatus: req.query.orderStatus as string | undefined,
      deliveryStatus: req.query.deliveryStatus as string | undefined,
      settlementStatus: req.query.settlementStatus as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 15,
      sortBy: req.query.sortBy as 'newest' | 'oldest' | 'amount_high' | 'amount_low' | undefined,
    });

    res.json({ success: true, data: data.transactions, meta: { pagination: data.pagination, summary: data.summary } });
  } catch (err) {
    next(err);
  }
}

export async function getAdminTransactions(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = await transactionService.listTransactions(req.user!._id.toString(), 'admin', {
      search: req.query.search as string | undefined,
      paymentStatus: req.query.paymentStatus as string | undefined,
      orderStatus: req.query.orderStatus as string | undefined,
      deliveryStatus: req.query.deliveryStatus as string | undefined,
      settlementStatus: req.query.settlementStatus as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
      page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
      sortBy: req.query.sortBy as 'newest' | 'oldest' | 'amount_high' | 'amount_low' | undefined,
    });

    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getTransactionById(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tx = await transactionService.getTransactionDetail(
      req.params.id,
      req.user!._id.toString(),
      req.user!.role
    );
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

export async function getTransactionReceipt(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const receipt = await transactionService.getTransactionReceipt(
      req.params.id,
      req.user!._id.toString(),
      req.user!.role
    );
    res.json({ success: true, data: receipt });
  } catch (err) {
    next(err);
  }
}

export async function payTransactionFromWallet(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tx = await transactionService.payTransactionWithWallet(
      req.params.id,
      req.user!._id.toString()
    );
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

export async function createPaymentOrder(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const order = await transactionService.createTransactionPaymentOrder(
      req.params.id,
      req.user!._id.toString()
    );
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

export async function verifyRazorpayPayment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await transactionService.verifyTransactionRazorpayPayment({
      transactionId: req.params.id,
      buyerId: req.user!._id.toString(),
      razorpay_order_id: req.body.razorpay_order_id,
      razorpay_payment_id: req.body.razorpay_payment_id,
      razorpay_signature: req.body.razorpay_signature,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function recordPaymentFailure(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tx = await transactionService.recordTransactionPaymentFailure({
      transactionId: req.params.id,
      buyerId: req.user!._id.toString(),
      orderId: req.body.orderId,
      reason: req.body.reason,
    });
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

export async function updateDeliveryStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tx = await transactionService.updateDeliveryAndOrderStatus({
      transactionId: req.params.id,
      userId: req.user!._id.toString(),
      role: req.user!.role,
      nextStatus: req.body.status as OrderStatus,
      notes: req.body.notes,
    });
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}

export async function updateSettlement(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const tx = await transactionService.updateSettlementStatus({
      transactionId: req.params.id,
      adminId: req.user!._id.toString(),
      settlementStatus: req.body.settlementStatus as SettlementStatus,
      settlementReference: req.body.settlementReference,
      settlementNotes: req.body.settlementNotes,
    });
    res.json({ success: true, data: tx });
  } catch (err) {
    next(err);
  }
}
