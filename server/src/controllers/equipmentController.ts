import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Equipment } from '../models/Equipment';
import { EquipmentOrder } from '../models/EquipmentOrder';
import { redeemRewardPoints } from '../services/rewardService';
import { createNotification } from '../services/notificationService';
import { BadRequestError, NotFoundError } from '../utils/errors';

export async function listEquipment(req: Request, res: Response, next: NextFunction) {
  try {
    const { category, search, sort = 'newest', page = '1', limit = '12', includeOutOfStock } = req.query as Record<string, string>;
    const filter: Record<string, unknown> = includeOutOfStock === 'true' ? {} : { inStock: true };
    if (category && category !== 'all') filter.category = category;
    if (search) {
      filter.$or = [
        { name: new RegExp(search, 'i') },
        { brand: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
      ];
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { discountedPrice: 1 };
    else if (sort === 'price_desc') sortObj = { discountedPrice: -1 };
    else if (sort === 'rating') sortObj = { ratings: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, parseInt(limit, 10) || 12);
    const skip = (pageNum - 1) * limitNum;

    const [items, total] = await Promise.all([
      Equipment.find(filter).sort(sortObj).skip(skip).limit(limitNum),
      Equipment.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        items,
        pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getEquipmentById(req: Request, res: Response, next: NextFunction) {
  try {
    const item = await Equipment.findById(req.params.id);
    if (!item) throw new NotFoundError('Equipment not found');
    res.json({ success: true, data: item });
  } catch (err) {
    next(err);
  }
}

export async function placeEquipmentOrder(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { items, shippingAddress, rewardPointsToUse = 0 } = req.body as {
      items: Array<{ equipmentId: string; quantity: number }>;
      shippingAddress: string;
      rewardPointsToUse?: number;
    };

    if (!items || items.length === 0) {
      throw new BadRequestError('Order must contain at least one item');
    }

    let totalAmount = 0;
    let maxRedeemable = 0;
    const orderItems: Array<{ equipmentId: unknown; name: string; quantity: number; price: number }> = [];

    for (const item of items) {
      const eq = await Equipment.findById(item.equipmentId);
      if (!eq || !eq.inStock) {
        throw new NotFoundError(`Equipment item ${item.equipmentId} is unavailable`);
      }
      const qty = Math.max(1, Number(item.quantity));
      totalAmount += eq.discountedPrice * qty;
      maxRedeemable += eq.maxRewardPointsUsable * qty;
      orderItems.push({
        equipmentId: eq._id,
        name: eq.name,
        quantity: qty,
        price: eq.discountedPrice,
      });
    }

    const pointsToRedeem = Math.min(Math.max(0, Number(rewardPointsToUse)), maxRedeemable, Math.floor(totalAmount * 0.5));
    let rewardDiscount = 0;

    if (pointsToRedeem > 0) {
      const redeemed = await redeemRewardPoints({
        userId: req.user!._id,
        points: pointsToRedeem,
        description: `Discount applied on equipment order`,
      });
      rewardDiscount = redeemed.discountRupees;
    }

    const finalAmount = Math.max(0, totalAmount - rewardDiscount);
    const trackingNumber = `AGRI-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    const order = await EquipmentOrder.create({
      userId: req.user!._id,
      items: orderItems,
      totalAmount,
      rewardPointsUsed: pointsToRedeem,
      rewardDiscount,
      finalAmount,
      shippingAddress,
      status: 'confirmed',
      paymentStatus: 'cod',
      trackingNumber,
    });

    await createNotification({
      userId: req.user!._id,
      type: 'order_confirmed',
      title: `Equipment Order Confirmed (${trackingNumber})`,
      message: `Your order of ₹${finalAmount.toLocaleString('en-IN')} is confirmed and will be dispatched soon.`,
      data: { orderId: order._id.toString(), trackingNumber },
      emailTemplate: 'order_confirmed',
      emailData: { Tracking: trackingNumber, Total: `₹${finalAmount}`, Discount: `₹${rewardDiscount}` },
    });

    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

export async function getMyEquipmentOrders(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const orders = await EquipmentOrder.find({ userId: req.user!._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: orders });
  } catch (err) {
    next(err);
  }
}

export async function createEquipment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const {
      name,
      category,
      description,
      price,
      discountedPrice,
      images,
      seller,
      brand,
      isSponsoredOffer,
      sponsorTag,
      stockQuantity,
      maxRewardPointsUsable,
    } = req.body;

    const numPrice = Number(price);
    const numDiscounted = Number(discountedPrice || price);
    if (!numPrice || numPrice <= 0) {
      throw new BadRequestError('Price must be greater than 0');
    }

    const eq = await Equipment.create({
      name: String(name).trim(),
      category,
      description: String(description).trim(),
      price: numPrice,
      discountedPrice: numDiscounted,
      images: Array.isArray(images) ? images : images ? [String(images)] : [],
      seller: String(seller).trim(),
      brand: String(brand).trim(),
      isSponsoredOffer: Boolean(isSponsoredOffer),
      sponsorTag: sponsorTag ? String(sponsorTag).trim() : undefined,
      inStock: Number(stockQuantity ?? 50) > 0,
      stockQuantity: Number(stockQuantity ?? 50),
      maxRewardPointsUsable: Number(maxRewardPointsUsable ?? 200),
      isDemo: false,
    });

    res.status(201).json({ success: true, data: eq });
  } catch (err) {
    next(err);
  }
}

export async function updateEquipment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const updates: Record<string, unknown> = { ...req.body };
    if (updates.stockQuantity !== undefined) {
      const qty = Number(updates.stockQuantity);
      updates.stockQuantity = qty;
      if (updates.inStock === undefined) {
        updates.inStock = qty > 0;
      }
    }
    const eq = await Equipment.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!eq) throw new NotFoundError('Equipment not found');
    res.json({ success: true, data: eq });
  } catch (err) {
    next(err);
  }
}

export async function deleteEquipment(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const eq = await Equipment.findByIdAndDelete(req.params.id);
    if (!eq) throw new NotFoundError('Equipment not found');
    res.json({ success: true, message: 'Equipment removed successfully' });
  } catch (err) {
    next(err);
  }
}
