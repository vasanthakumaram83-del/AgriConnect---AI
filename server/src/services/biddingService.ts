import mongoose from 'mongoose';
import { Product } from '../models/Product';
import { Bid } from '../models/Bid';
import { Transaction } from '../models/Transaction';
import { User } from '../models/User';
import { FarmerProfile } from '../models/FarmerProfile';
import { BuyerProfile } from '../models/BuyerProfile';
import { AuditLog } from '../models/AuditLog';
import { emitToProduct } from '../config/socket';
import { createNotification } from './notificationService';
import { creditRewardPoints } from './rewardService';
import { generateInvoiceForTransaction } from './invoiceService';
import { BadRequestError, ForbiddenError, NotFoundError, ConflictError } from '../utils/errors';
import { PLATFORM_FEE_RATE, REWARD_POINTS } from '../utils/constants';

export async function placeBid(params: {
  productId: string;
  buyerId: string;
  amount: number;
  quantity: number;
  message?: string;
  deliveryRequirement?: string;
}) {
  const { productId, buyerId, amount, quantity, message, deliveryRequirement } = params;

  const product = await Product.findById(productId);
  if (!product) {
    throw new NotFoundError('Product listing not found');
  }

  if (product.farmerId.toString() === buyerId) {
    throw new ForbiddenError('Farmers cannot bid on their own listings', 'SELF_BID_FORBIDDEN');
  }

  if (!['active', 'bidding'].includes(product.status)) {
    throw new BadRequestError('Bidding is closed for this product listing', 'LISTING_CLOSED');
  }

  if (product.expiresAt && new Date() > product.expiresAt) {
    await Product.findByIdAndUpdate(productId, { status: 'expired' });
    throw new BadRequestError('This product listing has expired', 'LISTING_EXPIRED');
  }

  if (amount < product.minimumPrice) {
    throw new BadRequestError(
      `Bid amount (₹${amount}) cannot be below the minimum acceptable price (₹${product.minimumPrice})`,
      'BID_BELOW_MINIMUM'
    );
  }

  if (quantity <= 0 || quantity > product.quantity) {
    throw new BadRequestError(
      `Requested quantity must be between 1 and ${product.quantity} ${product.quantityUnit}`,
      'INVALID_QUANTITY'
    );
  }

  const minRequired = product.currentHighestBid > 0 ? product.currentHighestBid : product.minimumPrice - 1;
  if (product.currentHighestBid > 0 && amount <= product.currentHighestBid) {
    throw new ConflictError(
      `Your bid (₹${amount}) must exceed the current highest bid (₹${product.currentHighestBid})`,
      'BID_TOO_LOW'
    );
  }

  const previousHighestBidderId = product.highestBidderId?.toString();

  // Atomic conditional update to prevent race conditions when two buyers bid simultaneously
  const updatedProduct = await Product.findOneAndUpdate(
    {
      _id: productId,
      status: { $in: ['active', 'bidding'] },
      $or: [{ currentHighestBid: { $lt: amount } }, { currentHighestBid: 0 }],
    },
    {
      $set: {
        currentHighestBid: amount,
        highestBidderId: new mongoose.Types.ObjectId(buyerId),
        status: 'bidding',
      },
      $inc: { totalBids: 1 },
    },
    { new: true }
  );

  if (!updatedProduct) {
    throw new ConflictError(
      'Another buyer just placed a higher or equal bid. Please bid higher.',
      'BID_RACE_CONFLICT'
    );
  }

  // Mark previous active bids as outbid
  await Bid.updateMany(
    { productId, status: 'active' },
    { $set: { status: 'outbid' } }
  );

  const bid = await Bid.create({
    productId,
    buyerId,
    amount,
    quantity,
    message,
    deliveryRequirement,
    status: 'active',
  });

  const populatedBid = await Bid.findById(bid._id).populate('buyerId', 'name phone');

  // Real-time Socket.IO broadcast to everyone viewing this product
  emitToProduct(productId, 'bid:new', {
    bid: populatedBid,
    product: {
      _id: updatedProduct._id,
      currentHighestBid: updatedProduct.currentHighestBid,
      totalBids: updatedProduct.totalBids,
      status: updatedProduct.status,
    },
  });

  // Notify Farmer
  await createNotification({
    userId: product.farmerId,
    type: 'bid_received',
    title: `New Bid: ₹${amount}/${product.quantityUnit} on ${product.title}`,
    message: `A buyer placed a bid of ₹${amount}/${product.quantityUnit} for ${quantity} ${product.quantityUnit}.`,
    data: { productId, bidId: bid._id.toString(), amount },
    emailTemplate: 'new_bid',
    emailData: { Product: product.title, 'Bid Amount': `₹${amount}/${product.quantityUnit}`, Quantity: `${quantity} ${product.quantityUnit}` },
  });

  // Notify Outbid Buyer
  if (previousHighestBidderId && previousHighestBidderId !== buyerId && minRequired >= 0) {
    await createNotification({
      userId: previousHighestBidderId,
      type: 'outbid',
      title: `You were outbid on ${product.title}`,
      message: `New highest bid is ₹${amount}/${product.quantityUnit}. Place a higher bid to stay in the lead.`,
      data: { productId, newHighestBid: amount },
      emailTemplate: 'outbid',
      emailData: { Product: product.title, 'New Highest Bid': `₹${amount}/${product.quantityUnit}` },
    });
  }

  return { bid: populatedBid, product: updatedProduct };
}

export async function acceptBid(bidId: string, farmerId: string) {
  const bid = await Bid.findById(bidId);
  if (!bid) {
    throw new NotFoundError('Bid not found');
  }

  const product = await Product.findById(bid.productId);
  if (!product) {
    throw new NotFoundError('Associated product not found');
  }

  if (product.farmerId.toString() !== farmerId) {
    throw new ForbiddenError('Only the listing owner can accept bids');
  }

  if (!['active', 'bidding'].includes(product.status)) {
    throw new ConflictError('This listing is already closed or has an accepted bid', 'ALREADY_ACCEPTED');
  }

  if (!['active', 'outbid'].includes(bid.status)) {
    throw new BadRequestError('This bid is no longer eligible to be accepted', 'BID_NOT_ELIGIBLE');
  }

  // Atomic lock on product status to ensure two bids can NEVER be accepted simultaneously
  const closedProduct = await Product.findOneAndUpdate(
    { _id: product._id, status: { $in: ['active', 'bidding'] } },
    { $set: { status: 'bid_accepted' } },
    { new: true }
  );

  if (!closedProduct) {
    throw new ConflictError('Bid acceptance already processed for this listing', 'DUPLICATE_ACCEPTANCE');
  }

  // Accept chosen bid and reject all other bids on this product
  const acceptedBid = await Bid.findByIdAndUpdate(bidId, { $set: { status: 'accepted' } }, { new: true });
  const otherBids = await Bid.find({ productId: product._id, _id: { $ne: bidId }, status: { $in: ['active', 'outbid'] } });
  await Bid.updateMany(
    { productId: product._id, _id: { $ne: bidId }, status: { $in: ['active', 'outbid'] } },
    { $set: { status: 'rejected' } }
  );

  const totalAmount = Math.round(bid.amount * bid.quantity * 100) / 100;
  const platformFee = Math.round(totalAmount * PLATFORM_FEE_RATE * 100) / 100;
  const farmerAmount = Math.round((totalAmount - platformFee) * 100) / 100;
  const paymentDeadline = new Date(Date.now() + 48 * 60 * 60 * 1000);
  const farmerUser = await User.findById(product.farmerId).select('name phone');

  const transaction = await Transaction.create({
    productId: product._id,
    farmerId: product.farmerId,
    buyerId: bid.buyerId,
    bidId: bid._id,
    agreedPrice: bid.amount,
    quantity: bid.quantity,
    totalAmount,
    platformFee,
    farmerAmount,
    status: 'confirmed',
    orderStatus: 'payment_pending',
    paymentStatus: 'pending',
    paymentDeadline,
    deliveryStatus: 'pending',
    settlementStatus: 'pending',
    statusHistory: [
      {
        status: 'bid_accepted',
        actorRole: 'farmer',
        note: `Farmer accepted bid of ₹${bid.amount}/${product.quantityUnit}`,
        timestamp: new Date(),
      },
      {
        status: 'payment_pending',
        actorRole: 'system',
        note: `Payment due by ${paymentDeadline.toLocaleDateString('en-IN')}`,
        timestamp: new Date(),
      },
    ],
    isDemo: product.isDemo,
  });

  // Automatically generate unique invoice linked to this transaction
  const invoice = await generateInvoiceForTransaction(transaction._id);

  // Update stats
  await FarmerProfile.findOneAndUpdate({ userId: product.farmerId }, { $inc: { totalSales: 1 } });
  await BuyerProfile.findOneAndUpdate({ userId: bid.buyerId }, { $inc: { totalPurchases: 1 } });

  // Credit farmer reward points idempotently
  await creditRewardPoints({
    userId: product.farmerId,
    points: REWARD_POINTS.SALE_COMPLETED,
    source: 'sale',
    referenceId: transaction._id.toString(),
    description: `Earned ${REWARD_POINTS.SALE_COMPLETED} points for closing sale of ${product.title}`,
    idempotencyKey: `sale-${transaction._id.toString()}`,
  });

  // Emit real-time Socket.IO events
  const productIdStr = product._id.toString();
  emitToProduct(productIdStr, 'bid:accepted', { bid: acceptedBid, transaction });
  emitToProduct(productIdStr, 'listing:closed', { productId: productIdStr, status: 'bid_accepted' });

  // Notify winning buyer with full order details
  await createNotification({
    userId: bid.buyerId,
    type: 'bid_accepted',
    title: `Congratulations! Bid Accepted — ${transaction.orderId}`,
    message: `Congratulations! Your bid on ${product.title} (${bid.quantity} ${product.quantityUnit} @ ₹${bid.amount}/${product.quantityUnit}, Total ₹${totalAmount.toLocaleString('en-IN')}) was accepted by ${farmerUser?.name || 'the farmer'}${farmerUser?.phone ? ` (${farmerUser.phone})` : ''}. Order ID: ${transaction.orderId}. Complete payment by ${paymentDeadline.toLocaleDateString('en-IN')}.`,
    data: {
      productId: productIdStr,
      transactionId: transaction._id.toString(),
      orderId: transaction.orderId,
      totalAmount,
      paymentDeadline: paymentDeadline.toISOString(),
    },
    emailTemplate: 'bid_accepted',
    emailData: {
      OrderID: transaction.orderId,
      Product: product.title,
      Quantity: `${bid.quantity} ${product.quantityUnit}`,
      'Agreed Price': `₹${bid.amount}/${product.quantityUnit}`,
      Total: `₹${totalAmount}`,
      Farmer: `${farmerUser?.name || 'Farmer'} (${farmerUser?.phone || ''})`,
      'Payment Deadline': paymentDeadline.toLocaleDateString('en-IN'),
    },
  });

  // Notify rejected buyers
  const notifiedBuyers = new Set<string>([bid.buyerId.toString()]);
  for (const other of otherBids) {
    const otherBuyerId = other.buyerId.toString();
    if (!notifiedBuyers.has(otherBuyerId)) {
      notifiedBuyers.add(otherBuyerId);
      await createNotification({
        userId: other.buyerId,
        type: 'bid_rejected',
        title: `Listing Closed: ${product.title}`,
        message: `The farmer accepted another offer for ${product.title}. Explore more produce in the marketplace.`,
        data: { productId: productIdStr },
      });
    }
  }

  await AuditLog.create({
    userId: farmerId,
    action: 'BID_ACCEPTED',
    resource: 'Transaction',
    resourceId: transaction._id.toString(),
    details: { productId: productIdStr, bidId, totalAmount },
  });

  return { bid: acceptedBid, transaction, product: closedProduct, invoice };
}

export async function rejectBid(bidId: string, farmerId: string) {
  const bid = await Bid.findById(bidId);
  if (!bid) {
    throw new NotFoundError('Bid not found');
  }

  const product = await Product.findById(bid.productId);
  if (!product) {
    throw new NotFoundError('Product not found');
  }

  if (product.farmerId.toString() !== farmerId) {
    throw new ForbiddenError('Only the listing owner can reject bids');
  }

  if (bid.status === 'accepted') {
    throw new BadRequestError('Cannot reject an already accepted bid');
  }

  bid.status = 'rejected';
  await bid.save();

  emitToProduct(product._id.toString(), 'bid:rejected', { bid });

  await createNotification({
    userId: bid.buyerId,
    type: 'bid_rejected',
    title: `Bid Declined on ${product.title}`,
    message: `Your bid of ₹${bid.amount}/${product.quantityUnit} was declined by the farmer.`,
    data: { productId: product._id.toString(), bidId },
  });

  return bid;
}
