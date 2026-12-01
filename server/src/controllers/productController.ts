import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import { Product } from '../models/Product';
import { Bid } from '../models/Bid';
import { FarmerProfile } from '../models/FarmerProfile';
import { creditRewardPoints } from '../services/rewardService';
import { createNotification } from '../services/notificationService';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors';
import { REWARD_POINTS } from '../utils/constants';

export async function createProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    const uploadedImages = files.map((f) => `/uploads/${f.filename}`);

    const expectedPrice = Number(req.body.expectedPrice);
    const minimumPrice = Number(req.body.minimumPrice);
    if (minimumPrice > expectedPrice) {
      throw new BadRequestError('Minimum acceptable price cannot exceed expected price');
    }

    const product = await Product.create({
      farmerId: req.user!._id,
      title: req.body.title,
      category: req.body.category,
      description: req.body.description || '',
      quantity: Number(req.body.quantity),
      quantityUnit: req.body.quantityUnit || 'kg',
      qualityGrade: req.body.qualityGrade || 'A',
      harvestDate: req.body.harvestDate ? new Date(req.body.harvestDate) : new Date(),
      location: req.body.location,
      state: req.body.state,
      district: req.body.district || '',
      images: uploadedImages.length > 0 ? uploadedImages : req.body.images || [],
      expectedPrice,
      minimumPrice,
      status: req.body.status === 'draft' ? 'draft' : 'active',
      expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    await creditRewardPoints({
      userId: req.user!._id,
      points: REWARD_POINTS.LISTING_CREATED,
      source: 'listing',
      referenceId: product._id.toString(),
      description: `Listed ${product.title} (${product.quantity} ${product.quantityUnit})`,
      idempotencyKey: `listing-${product._id.toString()}`,
    });

    await createNotification({
      userId: req.user!._id,
      type: 'system',
      title: `Listing Published: ${product.title}`,
      message: `Your listing for ${product.quantity} ${product.quantityUnit} is now live for buyer bids.`,
      data: { productId: product._id.toString() },
      emailTemplate: 'listing_created',
      emailData: { Product: product.title, Quantity: `${product.quantity} ${product.quantityUnit}`, 'Min Price': `₹${minimumPrice}` },
    });

    res.status(201).json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      category,
      state,
      qualityGrade,
      minPrice,
      maxPrice,
      status,
      search,
      sort = 'newest',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string>;

    const filter: Record<string, unknown> = {};
    if (status) {
      filter.status = status;
    } else {
      filter.status = { $in: ['active', 'bidding'] };
    }

    if (category && category !== 'All') filter.category = category;
    if (state && state !== 'All') filter.state = new RegExp(state, 'i');
    if (qualityGrade && qualityGrade !== 'All') filter.qualityGrade = qualityGrade;

    if (minPrice || maxPrice) {
      filter.minimumPrice = {};
      if (minPrice) (filter.minimumPrice as Record<string, number>).$gte = Number(minPrice);
      if (maxPrice) (filter.minimumPrice as Record<string, number>).$lte = Number(maxPrice);
    }

    if (search) {
      filter.$or = [
        { title: new RegExp(search, 'i') },
        { category: new RegExp(search, 'i') },
        { location: new RegExp(search, 'i') },
        { state: new RegExp(search, 'i') },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    let sortQuery: Record<string, 1 | -1> = { createdAt: -1 };
    if (sort === 'price_asc') sortQuery = { minimumPrice: 1 };
    else if (sort === 'price_desc') sortQuery = { minimumPrice: -1 };
    else if (sort === 'highest_bid') sortQuery = { currentHighestBid: -1 };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('farmerId', 'name phone isVerified')
        .sort(sortQuery)
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        products,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProductById(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await Product.findById(req.params.id).populate('farmerId', 'name phone isVerified');
    if (!product) {
      throw new NotFoundError('Product listing not found');
    }

    const [farmerProfile, bids] = await Promise.all([
      FarmerProfile.findOne({ userId: product.farmerId._id }),
      Bid.find({ productId: product._id }).populate('buyerId', 'name phone').sort({ amount: -1, createdAt: -1 }),
    ]);

    res.json({
      success: true,
      data: { product, farmerProfile, bids },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new NotFoundError('Product not found');
    if (product.farmerId.toString() !== req.user!._id.toString()) {
      throw new ForbiddenError('You can only edit your own listings');
    }
    if (!['draft', 'active'].includes(product.status)) {
      throw new BadRequestError('Cannot edit a listing once bidding has closed or bids are active');
    }

    const allowedFields = [
      'title',
      'category',
      'description',
      'quantity',
      'quantityUnit',
      'qualityGrade',
      'harvestDate',
      'location',
      'state',
      'district',
      'expectedPrice',
      'minimumPrice',
      'expiresAt',
    ];
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        (product as unknown as Record<string, unknown>)[key] = req.body[key];
      }
    }

    await product.save();
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function updateProductStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new NotFoundError('Product not found');
    if (product.farmerId.toString() !== req.user!._id.toString() && req.user!.role !== 'admin') {
      throw new ForbiddenError('Not authorized to update this listing');
    }

    product.status = req.body.status;
    await product.save();
    res.json({ success: true, data: product });
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new NotFoundError('Product not found');
    if (product.farmerId.toString() !== req.user!._id.toString()) {
      throw new ForbiddenError('Not authorized to delete this listing');
    }
    if (product.totalBids > 0 && product.status !== 'draft') {
      throw new BadRequestError('Cannot delete a listing that already has bids. Cancel it instead.');
    }

    product.status = 'cancelled';
    await product.save();
    res.json({ success: true, message: 'Listing cancelled' });
  } catch (err) {
    next(err);
  }
}

export async function getMyListings(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const products = await Product.find({ farmerId: req.user!._id }).sort({ createdAt: -1 });
    res.json({ success: true, data: products });
  } catch (err) {
    next(err);
  }
}
