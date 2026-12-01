import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env';
import { Transaction, ITransaction, OrderStatus, DeliveryStatus, SettlementStatus } from '../models/Transaction';
import { syncInvoiceStatus } from './invoiceService';
import { Payment } from '../models/Payment';
import { Product } from '../models/Product';
import { AuditLog } from '../models/AuditLog';
import { debitWallet, creditWallet } from './walletService';
import { createNotification } from './notificationService';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';

function getRazorpayClient(): Razorpay | null {
  if (!env.razorpayKeyId || !env.razorpayKeySecret) return null;
  return new Razorpay({ key_id: env.razorpayKeyId, key_secret: env.razorpayKeySecret });
}

function generateReceiptNumber(): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `RCPT-${datePart}-${rand}`;
}

export interface TransactionFilterParams {
  search?: string;
  paymentStatus?: string;
  orderStatus?: string;
  deliveryStatus?: string;
  settlementStatus?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  limit?: number;
  sortBy?: 'newest' | 'oldest' | 'amount_high' | 'amount_low';
}

function buildTransactionQuery(baseFilter: Record<string, unknown>, filters: TransactionFilterParams) {
  const query: Record<string, unknown> = { ...baseFilter };

  if (filters.paymentStatus && filters.paymentStatus !== 'all') {
    query.paymentStatus = filters.paymentStatus;
  }

  if (filters.orderStatus && filters.orderStatus !== 'all') {
    if (filters.orderStatus === 'in_progress') {
      query.orderStatus = { $in: ['order_confirmed', 'ready_for_pickup', 'in_transit', 'payment_completed'] };
    } else if (filters.orderStatus === 'pending_payment') {
      query.paymentStatus = 'pending';
      query.orderStatus = { $nin: ['cancelled', 'refunded'] };
    } else {
      query.orderStatus = filters.orderStatus;
    }
  }

  if (filters.deliveryStatus && filters.deliveryStatus !== 'all') {
    query.deliveryStatus = filters.deliveryStatus;
  }

  if (filters.settlementStatus && filters.settlementStatus !== 'all') {
    query.settlementStatus = filters.settlementStatus;
  }

  if (filters.dateFrom || filters.dateTo) {
    const dateRange: Record<string, Date> = {};
    if (filters.dateFrom) dateRange.$gte = new Date(filters.dateFrom);
    if (filters.dateTo) {
      const end = new Date(filters.dateTo);
      end.setHours(23, 59, 59, 999);
      dateRange.$lte = end;
    }
    query.createdAt = dateRange;
  }

  return query;
}

function applyPostPopulateSearch(
  records: ITransaction[],
  search?: string
): ITransaction[] {
  if (!search || !search.trim()) return records;
  const q = search.trim().toLowerCase();
  return records.filter((tx) => {
    const product = tx.productId as unknown as { title?: string; category?: string } | undefined;
    const farmer = tx.farmerId as unknown as { name?: string; phone?: string } | undefined;
    const buyer = tx.buyerId as unknown as { name?: string; phone?: string } | undefined;
    return (
      (tx.orderId || '').toLowerCase().includes(q) ||
      (tx.transactionNumber || '').toLowerCase().includes(q) ||
      tx._id.toString().toLowerCase().includes(q) ||
      (tx.paymentReference || '').toLowerCase().includes(q) ||
      (product?.title || '').toLowerCase().includes(q) ||
      (product?.category || '').toLowerCase().includes(q) ||
      (farmer?.name || '').toLowerCase().includes(q) ||
      (buyer?.name || '').toLowerCase().includes(q)
    );
  });
}

export async function listTransactions(
  userId: string,
  role: 'farmer' | 'buyer' | 'admin',
  filters: TransactionFilterParams
) {
  const baseFilter: Record<string, unknown> =
    role === 'farmer' ? { farmerId: userId } : role === 'buyer' ? { buyerId: userId } : {};

  const query = buildTransactionQuery(baseFilter, filters);

  let sort: Record<string, 1 | -1> = { createdAt: -1 };
  if (filters.sortBy === 'oldest') sort = { createdAt: 1 };
  else if (filters.sortBy === 'amount_high') sort = { totalAmount: -1 };
  else if (filters.sortBy === 'amount_low') sort = { totalAmount: 1 };

  const allMatching = await Transaction.find(query)
    .populate('productId', 'title category quantity quantityUnit location images')
    .populate('farmerId', 'name phone email')
    .populate('buyerId', 'name phone email')
    .populate('bidId', 'amount quantity status createdAt')
    .sort(sort);

  const searched = applyPostPopulateSearch(allMatching, filters.search);
  const total = searched.length;
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(50, Math.max(1, filters.limit || 15));
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const paginated = searched.slice((page - 1) * limit, page * limit);

  // Summary across user's scoped transactions (unfiltered by tab/search for consistent KPIs)
  const allScoped = await Transaction.find(baseFilter).select('totalAmount farmerAmount paymentStatus orderStatus settlementStatus');
  const summary = {
    totalCount: allScoped.length,
    pendingPaymentCount: allScoped.filter((t) => t.paymentStatus === 'pending' && t.orderStatus !== 'cancelled').length,
    paidCount: allScoped.filter((t) => t.paymentStatus === 'paid').length,
    completedCount: allScoped.filter((t) => t.orderStatus === 'completed').length,
    settledCount: allScoped.filter((t) => t.settlementStatus === 'settled').length,
    settlementIssueCount: allScoped.filter((t) => t.settlementStatus === 'failed').length,
    totalVolume: allScoped.filter((t) => t.paymentStatus === 'paid').reduce((s, t) => s + t.totalAmount, 0),
    totalFarmerEarnings: allScoped.filter((t) => t.paymentStatus === 'paid').reduce((s, t) => s + t.farmerAmount, 0),
  };

  return {
    transactions: paginated,
    pagination: { page, limit, total, totalPages },
    summary,
  };
}

export async function getTransactionDetail(transactionId: string, userId: string, role: string) {
  const tx = await Transaction.findById(transactionId)
    .populate('productId', 'title category quantity quantityUnit location images')
    .populate('farmerId', 'name phone email')
    .populate('buyerId', 'name phone email')
    .populate('bidId', 'amount quantity status createdAt');

  if (!tx) throw new NotFoundError('Transaction not found');

  const isOwner =
    tx.farmerId?._id?.toString() === userId ||
    tx.buyerId?._id?.toString() === userId ||
    role === 'admin';

  if (!isOwner) {
    throw new ForbiddenError('You are not authorized to view this transaction');
  }

  return tx;
}

export async function getTransactionReceipt(transactionId: string, userId: string, role: string) {
  const tx = await getTransactionDetail(transactionId, userId, role);
  if (tx.paymentStatus !== 'paid' && tx.paymentStatus !== 'refunded') {
    throw new BadRequestError('Receipt is only available after payment verification', 'PAYMENT_NOT_COMPLETED');
  }

  const product = tx.productId as unknown as { title?: string; category?: string; quantityUnit?: string; location?: { district?: string; state?: string } };
  const farmer = tx.farmerId as unknown as { name?: string; phone?: string; email?: string };
  const buyer = tx.buyerId as unknown as { name?: string; phone?: string; email?: string };

  return {
    receiptNumber: tx.receiptNumber || `RCPT-${tx.orderId}`,
    orderId: tx.orderId,
    transactionNumber: tx.transactionNumber,
    transactionId: tx._id.toString(),
    issuedAt: tx.paymentVerifiedAt || tx.updatedAt,
    cropName: product?.title || 'Agricultural Produce',
    cropCategory: product?.category || 'Produce',
    quantity: tx.quantity,
    unit: product?.quantityUnit || 'kg',
    agreedPrice: tx.agreedPrice,
    totalAmount: tx.totalAmount,
    platformFee: tx.platformFee,
    farmerAmount: tx.farmerAmount,
    paymentMethod: tx.paymentMethod || 'wallet',
    paymentReference: tx.paymentReference || tx.paymentOrderId || tx._id.toString(),
    paymentStatus: tx.paymentStatus,
    orderStatus: tx.orderStatus,
    deliveryStatus: tx.deliveryStatus,
    settlementStatus: tx.settlementStatus,
    farmer: { name: farmer?.name || 'Farmer', phone: farmer?.phone || '' },
    buyer: { name: buyer?.name || 'Buyer', phone: buyer?.phone || '' },
  };
}

async function finalizeVerifiedTransactionPayment(params: {
  tx: ITransaction;
  paymentMethod: 'wallet' | 'razorpay' | 'razorpay_sandbox_sim';
  paymentReference: string;
  paymentOrderId?: string;
}) {
  const { tx, paymentMethod, paymentReference, paymentOrderId } = params;

  tx.paymentStatus = 'paid';
  tx.orderStatus = 'order_confirmed';
  tx.status = 'confirmed';
  tx.paymentMethod = paymentMethod;
  tx.paymentReference = paymentReference;
  if (paymentOrderId) tx.paymentOrderId = paymentOrderId;
  tx.paymentVerifiedAt = new Date();
  tx.receiptNumber = tx.receiptNumber || generateReceiptNumber();
  tx.statusHistory.push(
    {
      status: 'payment_completed',
      actorRole: 'buyer',
      note: `Payment verified via ${paymentMethod} (Ref: ${paymentReference})`,
      timestamp: new Date(),
    },
    {
      status: 'order_confirmed',
      actorRole: 'system',
      note: `Order confirmed. Receipt ${tx.receiptNumber}`,
      timestamp: new Date(),
    }
  );
  await tx.save();
  await syncInvoiceStatus(tx._id, tx.paymentStatus, tx.orderStatus);

  await Product.findByIdAndUpdate(tx.productId, { $set: { status: 'sold' } });

  const product = await Product.findById(tx.productId).select('title');
  const cropTitle = product?.title || 'produce';

  await Promise.all([
    createNotification({
      userId: tx.farmerId,
      type: 'payment_success',
      title: `Order Confirmed — ${tx.orderId}`,
      message: `Buyer completed payment of ₹${tx.totalAmount.toLocaleString('en-IN')} for ${cropTitle}. Order ${tx.orderId} is confirmed. Please prepare produce for pickup/dispatch.`,
      data: { transactionId: tx._id.toString(), orderId: tx.orderId, receiptNumber: tx.receiptNumber },
    }),
    createNotification({
      userId: tx.buyerId,
      type: 'payment_success',
      title: `Payment Verified & Order Confirmed — ${tx.orderId}`,
      message: `Your payment of ₹${tx.totalAmount.toLocaleString('en-IN')} for ${cropTitle} is verified. Receipt: ${tx.receiptNumber}.`,
      data: { transactionId: tx._id.toString(), orderId: tx.orderId, receiptNumber: tx.receiptNumber },
    }),
    AuditLog.create({
      userId: tx.buyerId,
      action: 'TRANSACTION_PAYMENT_VERIFIED',
      resource: 'Transaction',
      resourceId: tx._id.toString(),
      details: { orderId: tx.orderId, paymentMethod, paymentReference, totalAmount: tx.totalAmount },
    }).catch(() => undefined),
  ]);

  return tx;
}

export async function payTransactionWithWallet(transactionId: string, buyerId: string) {
  const tx = await Transaction.findById(transactionId).populate('productId', 'title');
  if (!tx) throw new NotFoundError('Transaction not found');

  if (tx.buyerId.toString() !== buyerId) {
    throw new ForbiddenError('Only the buyer on this transaction can pay for it');
  }
  if (tx.orderStatus === 'cancelled' || tx.orderStatus === 'refunded') {
    throw new BadRequestError('Cannot pay for a cancelled or refunded order');
  }
  if (tx.paymentStatus === 'paid') {
    throw new BadRequestError('Transaction is already paid');
  }

  const productTitle = (tx.productId as unknown as { title?: string })?.title || 'produce';
  const { ledgerEntry } = await debitWallet({
    userId: buyerId,
    amount: tx.totalAmount,
    description: `Order ${tx.orderId} payment for ${productTitle}`,
    referenceId: tx._id.toString(),
    referenceType: 'transaction',
    idempotencyKey: `tx-pay-${tx._id.toString()}`,
  });

  await finalizeVerifiedTransactionPayment({
    tx,
    paymentMethod: 'wallet',
    paymentReference: `WAL-${ledgerEntry._id.toString().slice(-8).toUpperCase()}`,
  });

  return tx;
}

export async function createTransactionPaymentOrder(transactionId: string, buyerId: string) {
  const tx = await Transaction.findById(transactionId);
  if (!tx) throw new NotFoundError('Transaction not found');

  if (tx.buyerId.toString() !== buyerId) {
    throw new ForbiddenError('Only the buyer on this transaction can initiate payment');
  }
  if (tx.orderStatus === 'cancelled' || tx.orderStatus === 'refunded') {
    throw new BadRequestError('Cannot pay for a cancelled or refunded order');
  }
  if (tx.paymentStatus === 'paid') {
    throw new BadRequestError('Transaction is already paid');
  }

  const amountPaise = Math.round(tx.totalAmount * 100);
  const razorpay = getRazorpayClient();

  if (razorpay) {
    const order = await razorpay.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt: tx.orderId,
      notes: { userId: buyerId, transactionId: tx._id.toString(), orderId: tx.orderId },
    });

    await Payment.create({
      userId: buyerId,
      transactionId: tx._id,
      orderId: order.id,
      amount: tx.totalAmount,
      currency: 'INR',
      status: 'created',
      method: 'razorpay',
      isSimulated: false,
      metadata: { transactionId: tx._id.toString(), orderId: tx.orderId },
    });

    tx.paymentOrderId = order.id;
    await tx.save();

    return {
      orderId: order.id,
      transactionOrderId: tx.orderId,
      amount: amountPaise,
      amountRupees: tx.totalAmount,
      currency: 'INR',
      keyId: env.razorpayKeyId,
      isSimulated: false,
    };
  }

  const simulatedOrderId = `order_sim_tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await Payment.create({
    userId: buyerId,
    transactionId: tx._id,
    orderId: simulatedOrderId,
    amount: tx.totalAmount,
    currency: 'INR',
    status: 'created',
    method: 'razorpay_sandbox_sim',
    isSimulated: true,
    metadata: { transactionId: tx._id.toString(), orderId: tx.orderId },
  });

  tx.paymentOrderId = simulatedOrderId;
  await tx.save();

  return {
    orderId: simulatedOrderId,
    transactionOrderId: tx.orderId,
    amount: amountPaise,
    amountRupees: tx.totalAmount,
    currency: 'INR',
    keyId: 'rzp_test_simulated_sandbox',
    isSimulated: true,
  };
}

export async function verifyTransactionRazorpayPayment(params: {
  transactionId: string;
  buyerId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}) {
  const tx = await Transaction.findById(params.transactionId);
  if (!tx) throw new NotFoundError('Transaction not found');
  if (tx.buyerId.toString() !== params.buyerId) {
    throw new ForbiddenError('Only the buyer on this transaction can verify payment');
  }

  if (tx.paymentStatus === 'paid') {
    return { transaction: tx, alreadyPaid: true };
  }

  const payment = await Payment.findOne({ orderId: params.razorpay_order_id });
  if (!payment) throw new NotFoundError('Payment order not found');
  if (payment.userId.toString() !== params.buyerId) {
    throw new ForbiddenError('Payment order does not belong to current buyer');
  }
  if (payment.transactionId && payment.transactionId.toString() !== tx._id.toString()) {
    throw new BadRequestError('Payment order does not match this transaction');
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

    const sigBuf = Buffer.from(params.razorpay_signature || '');
    const expBuf = Buffer.from(expectedSignature);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      payment.status = 'failed';
      await payment.save();
      tx.paymentStatus = 'failed';
      tx.statusHistory.push({
        status: 'payment_failed',
        actorRole: 'system',
        note: 'Razorpay signature verification failed',
        timestamp: new Date(),
      });
      await tx.save();
      throw new BadRequestError('Payment signature verification failed', 'INVALID_SIGNATURE');
    }
  } else {
    if (!params.razorpay_order_id.startsWith('order_sim_')) {
      throw new BadRequestError('Invalid simulated order ID');
    }
  }

  payment.paymentId = params.razorpay_payment_id || `pay_sim_${Date.now()}`;
  payment.razorpaySignature = params.razorpay_signature;
  payment.status = 'captured';
  await payment.save();

  await finalizeVerifiedTransactionPayment({
    tx,
    paymentMethod: payment.isSimulated ? 'razorpay_sandbox_sim' : 'razorpay',
    paymentReference: payment.paymentId,
    paymentOrderId: payment.orderId,
  });

  return { transaction: tx, payment, alreadyPaid: false };
}

export async function recordTransactionPaymentFailure(params: {
  transactionId: string;
  buyerId: string;
  orderId?: string;
  reason?: string;
}) {
  const tx = await Transaction.findById(params.transactionId);
  if (!tx) throw new NotFoundError('Transaction not found');
  if (tx.buyerId.toString() !== params.buyerId) {
    throw new ForbiddenError('Unauthorized');
  }
  if (tx.paymentStatus === 'paid') {
    throw new BadRequestError('Transaction is already paid');
  }

  if (params.orderId) {
    await Payment.findOneAndUpdate(
      { orderId: params.orderId, userId: params.buyerId, status: 'created' },
      { $set: { status: 'failed' } }
    );
  }

  tx.paymentStatus = 'failed';
  tx.statusHistory.push({
    status: 'payment_failed',
    actorRole: 'buyer',
    note: params.reason || 'Payment cancelled or failed at checkout',
    timestamp: new Date(),
  });
  await tx.save();

  return tx;
}

export async function updateDeliveryAndOrderStatus(params: {
  transactionId: string;
  userId: string;
  role: 'farmer' | 'buyer' | 'admin';
  nextStatus: OrderStatus;
  notes?: string;
}) {
  const { transactionId, userId, role, nextStatus, notes } = params;
  const tx = await Transaction.findById(transactionId);
  if (!tx) throw new NotFoundError('Transaction not found');

  const isFarmer = role === 'farmer' && tx.farmerId.toString() === userId;
  const isBuyer = role === 'buyer' && tx.buyerId.toString() === userId;
  const isAdmin = role === 'admin';

  if (!isFarmer && !isBuyer && !isAdmin) {
    throw new ForbiddenError('Not authorized to update this order');
  }

  if (nextStatus === 'ready_for_pickup' || nextStatus === 'in_transit') {
    if (!isFarmer && !isAdmin) {
      throw new ForbiddenError('Only the farmer or admin can update dispatch status');
    }
    if (tx.paymentStatus !== 'paid') {
      throw new BadRequestError('Order cannot be dispatched before buyer payment is verified');
    }
    tx.orderStatus = nextStatus;
    tx.deliveryStatus = nextStatus as DeliveryStatus;
    if (nextStatus === 'in_transit') tx.dispatchedAt = new Date();
    if (notes) tx.deliveryNotes = notes;
    tx.statusHistory.push({
      status: nextStatus,
      actorRole: role,
      note: notes || (nextStatus === 'ready_for_pickup' ? 'Produce packed and ready for pickup' : 'Order is in transit'),
      timestamp: new Date(),
    });
    await tx.save();
    await syncInvoiceStatus(tx._id, tx.paymentStatus, tx.orderStatus);

    await createNotification({
      userId: tx.buyerId,
      type: 'system',
      title: `Order ${tx.orderId}: ${nextStatus === 'ready_for_pickup' ? 'Ready for Pickup' : 'In Transit'}`,
      message: notes || `Your order ${tx.orderId} is now ${nextStatus.replace(/_/g, ' ')}.`,
      data: { transactionId: tx._id.toString(), orderId: tx.orderId },
    });
    return tx;
  }

  if (nextStatus === 'completed' && isFarmer) {
    if (tx.paymentStatus !== 'paid') {
      throw new BadRequestError('Cannot complete order before buyer payment is verified');
    }
    if (tx.settlementStatus !== 'settled') {
      throw new BadRequestError('Farmer can mark order completed only after settlement is completed');
    }
    tx.orderStatus = 'completed';
    tx.status = 'completed';
    if (tx.deliveryStatus !== 'delivered') {
      tx.deliveryStatus = 'delivered';
      tx.deliveredAt = tx.deliveredAt || new Date();
    }
    tx.completedAt = new Date();
    if (notes) tx.deliveryNotes = notes;
    tx.statusHistory.push({
      status: 'completed',
      actorRole: 'farmer',
      note: notes || 'Order marked completed by farmer after settlement',
      timestamp: new Date(),
    });
    await tx.save();
    await syncInvoiceStatus(tx._id, tx.paymentStatus, tx.orderStatus);

    await createNotification({
      userId: tx.buyerId,
      type: 'system',
      title: `Order Completed — ${tx.orderId}`,
      message: `Farmer has marked Order ${tx.orderId} as completed after settlement.`,
      data: { transactionId: tx._id.toString(), orderId: tx.orderId },
    });
    return tx;
  }

  if (nextStatus === 'delivered' || nextStatus === 'completed') {
    if (!isBuyer && !isAdmin) {
      throw new ForbiddenError('Only the buyer or admin can confirm delivery');
    }
    if (tx.paymentStatus !== 'paid') {
      throw new BadRequestError('Cannot confirm delivery before payment is verified');
    }
    tx.deliveryStatus = 'delivered';
    tx.deliveredAt = new Date();
    tx.deliveryConfirmedByBuyer = true;
    tx.orderStatus = 'completed';
    tx.status = 'completed';
    tx.completedAt = new Date();
    if (notes) tx.deliveryNotes = notes;
    tx.statusHistory.push(
      {
        status: 'delivered',
        actorRole: role,
        note: notes || 'Delivery confirmed by buyer',
        timestamp: new Date(),
      },
      {
        status: 'completed',
        actorRole: 'system',
        note: 'Order marked completed; eligible for farmer settlement',
        timestamp: new Date(),
      }
    );
    await tx.save();
    await syncInvoiceStatus(tx._id, tx.paymentStatus, tx.orderStatus);

    await createNotification({
      userId: tx.farmerId,
      type: 'system',
      title: `Delivery Confirmed — ${tx.orderId}`,
      message: `Buyer confirmed delivery for Order ${tx.orderId}. Settlement status: ${tx.settlementStatus}.`,
      data: { transactionId: tx._id.toString(), orderId: tx.orderId },
    });
    return tx;
  }

  if (nextStatus === 'cancelled' || nextStatus === 'refunded') {
    const buyerEligiblePreTransit =
      isBuyer &&
      tx.deliveryStatus !== 'in_transit' &&
      tx.deliveryStatus !== 'delivered';

    if (!isAdmin && !buyerEligiblePreTransit) {
      throw new ForbiddenError('Only admin can cancel or refund orders that are already in transit or delivered');
    }

    let finalOrderStatus: OrderStatus = nextStatus;
    if (tx.paymentStatus === 'paid' && tx.refundStatus !== 'refunded') {
      // Eligible paid transaction cancelled -> credit buyer wallet if paid via wallet or sandbox sim
      if (tx.paymentMethod === 'wallet' || tx.paymentMethod === 'razorpay_sandbox_sim') {
        await creditWallet({
          userId: tx.buyerId,
          amount: tx.totalAmount,
          description: `Refund for cancelled Order ${tx.orderId}`,
          referenceId: tx._id.toString(),
          referenceType: 'refund',
          idempotencyKey: `tx-refund-${tx._id.toString()}`,
        });
      }
      tx.paymentStatus = 'refunded';
      tx.refundStatus = 'refunded';
      tx.refundReference = `REF-${tx.orderId}`;
      tx.refundedAt = new Date();
      finalOrderStatus = 'refunded';
    }

    tx.orderStatus = finalOrderStatus;
    tx.deliveryStatus = 'cancelled';
    tx.status = 'cancelled';
    tx.statusHistory.push({
      status: finalOrderStatus,
      actorRole: role,
      note:
        notes ||
        (finalOrderStatus === 'refunded'
          ? `Order cancelled & ₹${tx.totalAmount.toLocaleString('en-IN')} refunded (${tx.refundReference})`
          : 'Order cancelled'),
      timestamp: new Date(),
    });
    await tx.save();
    await syncInvoiceStatus(tx._id, tx.paymentStatus, tx.orderStatus);

    await Promise.all([
      createNotification({
        userId: tx.buyerId,
        type: 'system',
        title:
          finalOrderStatus === 'refunded'
            ? `Refund Processed — ${tx.orderId}`
            : `Order Cancelled — ${tx.orderId}`,
        message:
          finalOrderStatus === 'refunded'
            ? `₹${tx.totalAmount.toLocaleString('en-IN')} has been refunded for Order ${tx.orderId} (Ref: ${tx.refundReference}).`
            : `Order ${tx.orderId} has been cancelled.`,
        data: { transactionId: tx._id.toString(), orderId: tx.orderId },
      }),
      createNotification({
        userId: tx.farmerId,
        type: 'system',
        title: `Order ${finalOrderStatus === 'refunded' ? 'Cancelled & Refunded' : 'Cancelled'} — ${tx.orderId}`,
        message: `Order ${tx.orderId} was ${finalOrderStatus} by ${role}.`,
        data: { transactionId: tx._id.toString(), orderId: tx.orderId },
      }),
      AuditLog.create({
        userId,
        action: finalOrderStatus === 'refunded' ? 'TRANSACTION_REFUNDED' : 'TRANSACTION_CANCELLED',
        resource: 'Transaction',
        resourceId: tx._id.toString(),
        details: { orderId: tx.orderId, notes, refundReference: tx.refundReference },
      }).catch(() => undefined),
    ]);

    return tx;
  }

  throw new BadRequestError(`Unsupported status transition: ${nextStatus}`);
}

export async function updateSettlementStatus(params: {
  transactionId: string;
  adminId: string;
  settlementStatus: SettlementStatus;
  settlementReference?: string;
  settlementNotes?: string;
}) {
  const { transactionId, adminId, settlementStatus, settlementReference, settlementNotes } = params;
  const tx = await Transaction.findById(transactionId);
  if (!tx) throw new NotFoundError('Transaction not found');

  if (tx.paymentStatus !== 'paid') {
    throw new BadRequestError('Cannot settle an order whose buyer payment is not verified');
  }

  tx.settlementStatus = settlementStatus;
  if (settlementReference) tx.settlementReference = settlementReference;
  if (settlementNotes) tx.settlementNotes = settlementNotes;
  if (settlementStatus === 'settled') {
    tx.settledAt = new Date();
    tx.settlementReference = tx.settlementReference || `STL-${tx.orderId}`;
  }
  tx.statusHistory.push({
    status: `settlement_${settlementStatus}`,
    actorRole: 'admin',
    note: settlementNotes || `Settlement marked ${settlementStatus}${tx.settlementReference ? ` (Ref: ${tx.settlementReference})` : ''}`,
    timestamp: new Date(),
  });
  await tx.save();

  await Promise.all([
    createNotification({
      userId: tx.farmerId,
      type: 'system',
      title: `Settlement ${settlementStatus.toUpperCase()} — ${tx.orderId}`,
      message:
        settlementStatus === 'settled'
          ? `Settlement of ₹${tx.farmerAmount.toLocaleString('en-IN')} for Order ${tx.orderId} is verified (Ref: ${tx.settlementReference}).`
          : `Settlement status for Order ${tx.orderId} updated to ${settlementStatus}. ${settlementNotes || ''}`,
      data: { transactionId: tx._id.toString(), orderId: tx.orderId, settlementStatus },
    }),
    AuditLog.create({
      userId: adminId,
      action: 'TRANSACTION_SETTLEMENT_UPDATED',
      resource: 'Transaction',
      resourceId: tx._id.toString(),
      details: { orderId: tx.orderId, settlementStatus, settlementReference, settlementNotes },
    }).catch(() => undefined),
  ]);

  return tx;
}
