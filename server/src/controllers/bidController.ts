import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as biddingService from '../services/biddingService';
import { Bid } from '../models/Bid';

export async function placeBid(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await biddingService.placeBid({
      productId: req.body.productId,
      buyerId: req.user!._id.toString(),
      amount: Number(req.body.amount),
      quantity: Number(req.body.quantity),
      message: req.body.message,
      deliveryRequirement: req.body.deliveryRequirement,
    });
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getProductBids(req: Request, res: Response, next: NextFunction) {
  try {
    const bids = await Bid.find({ productId: req.params.productId })
      .populate('buyerId', 'name phone')
      .sort({ amount: -1, createdAt: -1 });
    res.json({ success: true, data: bids });
  } catch (err) {
    next(err);
  }
}

export async function getMyBids(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const bids = await Bid.find({ buyerId: req.user!._id })
      .populate('productId')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: bids });
  } catch (err) {
    next(err);
  }
}

export async function acceptBid(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await biddingService.acceptBid(req.params.id, req.user!._id.toString());
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function rejectBid(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const bid = await biddingService.rejectBid(req.params.id, req.user!._id.toString());
    res.json({ success: true, data: bid });
  } catch (err) {
    next(err);
  }
}
