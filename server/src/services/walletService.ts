import mongoose from 'mongoose';
import { Wallet, IWallet } from '../models/Wallet';
import { WalletLedger, IWalletLedger } from '../models/WalletLedger';
import { BadRequestError } from '../utils/errors';
import { createNotification } from './notificationService';

export async function getOrCreateWallet(userId: string | mongoose.Types.ObjectId): Promise<IWallet> {
  let wallet = await Wallet.findOne({ userId });
  if (!wallet) {
    wallet = await Wallet.create({ userId, balance: 0, totalDeposited: 0, totalSpent: 0 });
  }
  return wallet;
}

export async function creditWallet(params: {
  userId: string | mongoose.Types.ObjectId;
  amount: number;
  description: string;
  referenceId: string;
  referenceType: IWalletLedger['referenceType'];
  idempotencyKey: string;
}): Promise<{ wallet: IWallet; ledgerEntry: IWalletLedger; alreadyCredited: boolean }> {
  if (params.amount <= 0) {
    throw new BadRequestError('Credit amount must be positive', 'INVALID_AMOUNT');
  }

  const existing = await WalletLedger.findOne({ idempotencyKey: params.idempotencyKey });
  if (existing) {
    const wallet = await getOrCreateWallet(params.userId);
    return { wallet, ledgerEntry: existing, alreadyCredited: true };
  }

  const wallet = await getOrCreateWallet(params.userId);
  const updatedWallet = await Wallet.findOneAndUpdate(
    { _id: wallet._id },
    {
      $inc: { balance: params.amount, totalDeposited: params.amount },
      $set: { lastTransactionAt: new Date() },
    },
    { new: true }
  );

  if (!updatedWallet) {
    throw new Error('Failed to update wallet');
  }

  const previousBalance = updatedWallet.balance - params.amount;
  const ledgerEntry = await WalletLedger.create({
    walletId: wallet._id,
    userId: params.userId,
    type: 'credit',
    amount: params.amount,
    previousBalance,
    newBalance: updatedWallet.balance,
    description: params.description,
    referenceId: params.referenceId,
    referenceType: params.referenceType,
    status: 'completed',
    idempotencyKey: params.idempotencyKey,
  });

  return { wallet: updatedWallet, ledgerEntry, alreadyCredited: false };
}

export async function debitWallet(params: {
  userId: string | mongoose.Types.ObjectId;
  amount: number;
  description: string;
  referenceId: string;
  referenceType: IWalletLedger['referenceType'];
  idempotencyKey?: string;
}): Promise<{ wallet: IWallet; ledgerEntry: IWalletLedger }> {
  if (params.amount <= 0) {
    throw new BadRequestError('Debit amount must be positive', 'INVALID_AMOUNT');
  }

  if (params.idempotencyKey) {
    const existing = await WalletLedger.findOne({ idempotencyKey: params.idempotencyKey });
    if (existing) {
      const wallet = await getOrCreateWallet(params.userId);
      return { wallet, ledgerEntry: existing };
    }
  }

  const updatedWallet = await Wallet.findOneAndUpdate(
    { userId: params.userId, balance: { $gte: params.amount } },
    {
      $inc: { balance: -params.amount, totalSpent: params.amount },
      $set: { lastTransactionAt: new Date() },
    },
    { new: true }
  );

  if (!updatedWallet) {
    throw new BadRequestError('Insufficient wallet balance', 'INSUFFICIENT_BALANCE');
  }

  const previousBalance = updatedWallet.balance + params.amount;
  const ledgerEntry = await WalletLedger.create({
    walletId: updatedWallet._id,
    userId: params.userId,
    type: 'debit',
    amount: params.amount,
    previousBalance,
    newBalance: updatedWallet.balance,
    description: params.description,
    referenceId: params.referenceId,
    referenceType: params.referenceType,
    status: 'completed',
    idempotencyKey: params.idempotencyKey,
  });

  if (updatedWallet.balance < 1000) {
    await createNotification({
      userId: params.userId,
      type: 'low_balance',
      title: 'Low Wallet Balance Alert',
      message: `Your buyer wallet balance is ₹${updatedWallet.balance.toLocaleString('en-IN')}. Add funds to continue bidding seamlessly.`,
      data: { balance: updatedWallet.balance },
    });
  }

  return { wallet: updatedWallet, ledgerEntry };
}
