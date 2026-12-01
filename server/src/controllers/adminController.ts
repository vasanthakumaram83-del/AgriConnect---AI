import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Bid } from '../models/Bid';
import { Transaction } from '../models/Transaction';
import { Payment } from '../models/Payment';
import { AuditLog } from '../models/AuditLog';
import { NotFoundError } from '../utils/errors';

export async function getDashboardStats(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const [
      totalUsers,
      totalFarmers,
      totalBuyers,
      totalProducts,
      activeListings,
      totalBids,
      totalTransactions,
      volumeAgg,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'buyer' }),
      Product.countDocuments(),
      Product.countDocuments({ status: { $in: ['active', 'bidding'] } }),
      Bid.countDocuments(),
      Transaction.countDocuments(),
      Transaction.aggregate([{ $group: { _id: null, totalVolume: { $sum: '$totalAmount' } } }]),
    ]);

    res.json({
      success: true,
      data: {
        totalUsers,
        totalFarmers,
        totalBuyers,
        totalProducts,
        activeListings,
        totalBids,
        totalTransactions,
        totalVolume: volumeAgg[0]?.totalVolume || 0,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { role, page = '1', limit = '20' } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = {};
    if (role && role !== 'all') filter.role = role;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, parseInt(limit, 10) || 20);
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: { users, pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) } },
    });
  } catch (err) {
    next(err);
  }
}

export async function verifyUser(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, { isVerified: true }, { new: true });
    if (!user) throw new NotFoundError('User not found');

    await AuditLog.create({
      userId: req.user!._id,
      action: 'USER_VERIFIED',
      resource: 'User',
      resourceId: user._id.toString(),
    });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new NotFoundError('User not found');
    user.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !user.isActive;
    await user.save();

    await AuditLog.create({
      userId: req.user!._id,
      action: user.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
      resource: 'User',
      resourceId: user._id.toString(),
    });

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}

export async function getAllProducts(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const products = await Product.find().populate('farmerId', 'name phone').sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
}

export async function getAllBids(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const bids = await Bid.find()
      .populate('productId', 'title category')
      .populate('buyerId', 'name phone')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: bids });
  } catch (err) {
    next(err);
  }
}

export async function getAllTransactions(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const transactions = await Transaction.find()
      .populate('productId', 'title category')
      .populate('farmerId', 'name phone')
      .populate('buyerId', 'name phone')
      .sort({ createdAt: -1 })
      .limit(100);
    res.json({ success: true, data: transactions });
  } catch (err) {
    next(err);
  }
}

export async function getAllPayments(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const payments = await Payment.find().populate('userId', 'name phone').sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: payments });
  } catch (err) {
    next(err);
  }
}

export async function getAuditLogs(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const logs = await AuditLog.find().populate('userId', 'name role').sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: logs });
  } catch (err) {
    next(err);
  }
}
