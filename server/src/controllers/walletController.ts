import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { getOrCreateWallet } from '../services/walletService';
import { WalletLedger } from '../models/WalletLedger';

export async function getWallet(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const wallet = await getOrCreateWallet(req.user!._id);
    res.json({ success: true, data: wallet });
  } catch (err) {
    next(err);
  }
}

export async function getWalletTransactions(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.min(50, parseInt((req.query.limit as string) || '20', 10));
    const skip = (page - 1) * limit;

    const [transactions, total] = await Promise.all([
      WalletLedger.find({ userId: req.user!._id }).sort({ createdAt: -1 }).skip(skip).limit(limit),
      WalletLedger.countDocuments({ userId: req.user!._id }),
    ]);

    res.json({
      success: true,
      data: {
        transactions,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (err) {
    next(err);
  }
}
