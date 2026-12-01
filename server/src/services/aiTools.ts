import mongoose from 'mongoose';
import { User } from '../models/User';
import { FarmerProfile } from '../models/FarmerProfile';
import { Product } from '../models/Product';
import { Bid } from '../models/Bid';
import { Reward } from '../models/Reward';
import { RewardLedger } from '../models/RewardLedger';
import { Equipment } from '../models/Equipment';
import { Transaction } from '../models/Transaction';
import { Wallet } from '../models/Wallet';
import { BuyerProfile } from '../models/BuyerProfile';
import {
  getMarketPrices as fetchMarketPrices,
  getMarketRecommendations,
  getCropForecast,
  getPriceTrends as fetchMarketPriceTrends,
  getDemandAnalysis,
} from './marketService';
import { creditRewardPoints } from './rewardService';
import { CROP_CATEGORIES, QUANTITY_UNITS, QUALITY_GRADES, REWARD_POINTS } from '../utils/constants';
import { BadRequestError, ForbiddenError } from '../utils/errors';

export async function getFarmerProfile(userId: string) {
  const user = await User.findById(userId).select('name phone role language isVerified isPhoneVerified createdAt').lean();
  if (!user) return null;
  const profile = await FarmerProfile.findOne({ userId }).lean();
  return {
    id: user._id.toString(),
    name: user.name,
    role: user.role,
    language: user.language,
    isVerified: user.isVerified,
    location: profile ? `${profile.village ? `${profile.village}, ` : ''}${profile.district}, ${profile.state}` : 'India',
    state: profile?.state || 'Karnataka',
    district: profile?.district || '',
    village: profile?.village || '',
    farmingExperience: profile?.farmingExperience ?? 0,
    primaryCrops: profile?.primaryCrops || [],
  };
}

export async function getCropListings(userId: string) {
  const listings = await Product.find({ farmerId: userId })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();
  return listings.map((p) => ({
    id: p._id.toString(),
    title: p.title,
    category: p.category,
    quantity: p.quantity,
    unit: p.quantityUnit,
    qualityGrade: p.qualityGrade,
    expectedPrice: p.expectedPrice,
    minimumPrice: p.minimumPrice,
    currentHighestBid: p.currentHighestBid,
    totalBids: p.totalBids,
    status: p.status,
    location: p.location,
    state: p.state,
    createdAt: p.createdAt,
  }));
}

export async function getActiveBids(userId: string) {
  // Strictly scope to listings owned by this authenticated farmer
  const farmerProducts = await Product.find({
    farmerId: userId,
    status: { $in: ['active', 'bidding'] },
  })
    .select('_id title category quantity quantityUnit expectedPrice minimumPrice')
    .lean();

  if (farmerProducts.length === 0) {
    return { listingsCount: 0, bids: [] };
  }

  const productMap = new Map(farmerProducts.map((p) => [p._id.toString(), p]));
  const productIds = farmerProducts.map((p) => p._id);

  const bids = await Bid.find({
    productId: { $in: productIds },
    status: 'active',
  })
    .sort({ amount: -1, createdAt: -1 })
    .limit(20)
    .populate('buyerId', 'name')
    .lean();

  return {
    listingsCount: farmerProducts.length,
    bids: bids.map((b) => {
      const prod = productMap.get(b.productId.toString());
      const buyer = b.buyerId as unknown as { _id?: mongoose.Types.ObjectId; name?: string } | null;
      return {
        bidId: b._id.toString(),
        productId: b.productId.toString(),
        cropTitle: prod?.title || 'Crop Listing',
        category: prod?.category || '',
        buyerName: buyer?.name || 'Verified Buyer',
        bidAmount: b.amount,
        quantityOffered: b.quantity || prod?.quantity || 0,
        unit: prod?.quantityUnit || 'kg',
        expectedPrice: prod?.expectedPrice || 0,
        minimumPrice: prod?.minimumPrice || 0,
        status: b.status,
        bidDate: b.createdAt,
        message: b.message || '',
      };
    }),
  };
}

export async function compareAvailableBids(userId: string) {
  const { listingsCount, bids } = await getActiveBids(userId);
  if (bids.length === 0) {
    return {
      listingsCount,
      hasBids: false,
      strongestBid: null,
      allBids: [],
      note: 'No active buyer bids found on your listings yet.',
    };
  }

  // Rank bids by price (70%) and quantity match (30%)
  const ranked = [...bids].sort((a, b) => {
    const scoreA = a.bidAmount * 0.7 + a.quantityOffered * 0.3;
    const scoreB = b.bidAmount * 0.7 + b.quantityOffered * 0.3;
    return scoreB - scoreA;
  });

  const strongest = ranked[0];
  const second = ranked[1] || null;
  const priceDiff = second ? strongest.bidAmount - second.bidAmount : 0;
  const meetsExpected = strongest.bidAmount >= strongest.expectedPrice;

  return {
    listingsCount,
    hasBids: true,
    strongestBid: {
      ...strongest,
      meetsExpectedPrice: meetsExpected,
      leadOverSecondBid: priceDiff,
    },
    allBids: ranked.slice(0, 6),
    note: 'Only you can accept or reject a bid from your Listing Detail page.',
  };
}

export async function getMarketPrices(crop: string, state?: string) {
  const data = await fetchMarketPrices({ crop, state, sortBy: 'price_high' });
  return {
    crop,
    state: state || 'All States',
    prices: data.prices.slice(0, 6).map((p) => ({
      market: p.market,
      district: p.district,
      state: p.state,
      modalPrice: p.modalPrice,
      minPrice: p.minPrice,
      maxPrice: p.maxPrice,
      unit: p.unit,
      demandIndex: p.demandIndex,
      source: p.source || 'Agmarknet Sample Dataset',
      isSampleData: p.isSampleData ?? true,
      date: p.date,
      pctChange: p.pctChange,
    })),
    summary: data.summary,
    dataNotice: data.dataNotice,
    lastUpdated: data.lastUpdated,
  };
}

export async function recommendMarkets(crop: string, quantity = 100, state?: string) {
  const rec = await getMarketRecommendations({ crop, quantity, state });
  return rec;
}

export async function getPriceTrends(crop: string) {
  const [forecast, trends, demand] = await Promise.all([
    getCropForecast(crop),
    fetchMarketPriceTrends(crop, 30),
    getDemandAnalysis(),
  ]);

  const sortedDemand = [...demand].sort((a, b) => b.demandIndex - a.demandIndex);
  return {
    crop,
    forecast,
    recentPointsCount: trends.series?.length || trends.recordCount || 0,
    topDemandCrops: sortedDemand.slice(0, 5),
    decliningCrops: sortedDemand.filter((d) => d.trendDirection === 'falling' || d.demandIndex < 50).slice(0, 3),
    disclaimer: 'Historical figures and statistical forecasts are informational estimates, not guaranteed future prices.',
  };
}

export async function createCropListing(
  userId: string,
  userRole: string,
  draft: {
    crop: string;
    quantity: number;
    unit?: string;
    qualityGrade?: string;
    harvestDate?: string;
    expectedPrice: number;
    minimumPrice?: number;
    location?: string;
    state?: string;
    district?: string;
    confirmed: boolean;
  }
) {
  if (userRole !== 'farmer') {
    throw new ForbiddenError('Only farmer accounts can create crop listings.');
  }
  if (!draft.confirmed) {
    throw new BadRequestError('Explicit farmer confirmation is required before creating a crop listing.');
  }

  const matchedCategory =
    CROP_CATEGORIES.find((c) => c.toLowerCase() === draft.crop.trim().toLowerCase()) || 'Other';
  const unit = QUANTITY_UNITS.includes((draft.unit || 'kg') as (typeof QUANTITY_UNITS)[number])
    ? (draft.unit as (typeof QUANTITY_UNITS)[number])
    : 'kg';
  const grade = QUALITY_GRADES.includes((draft.qualityGrade || 'A').toUpperCase() as (typeof QUALITY_GRADES)[number])
    ? ((draft.qualityGrade || 'A').toUpperCase() as (typeof QUALITY_GRADES)[number])
    : 'A';

  const profile = await FarmerProfile.findOne({ userId }).lean();
  const state = draft.state || profile?.state || 'Karnataka';
  const district = draft.district || profile?.district || 'Bengaluru';
  const location = draft.location || `${district}, ${state}`;
  const expectedPrice = Math.max(1, Number(draft.expectedPrice));
  const minimumPrice = Math.max(1, Number(draft.minimumPrice || Math.round(expectedPrice * 0.9)));
  const quantity = Math.max(1, Number(draft.quantity));
  const harvestDate = draft.harvestDate ? new Date(draft.harvestDate) : new Date();

  const product = await Product.create({
    farmerId: userId,
    title: `${draft.crop.trim()} (Grade ${grade}) - ${quantity} ${unit}`,
    category: matchedCategory,
    description: `Listed via AgriBot AI Assistant. Fresh ${draft.crop.trim()} from ${location}.`,
    quantity,
    quantityUnit: unit,
    qualityGrade: grade,
    harvestDate: Number.isNaN(harvestDate.getTime()) ? new Date() : harvestDate,
    location,
    state,
    district,
    images: [],
    expectedPrice,
    minimumPrice,
    status: 'active',
  });

  await creditRewardPoints({
    userId: new mongoose.Types.ObjectId(userId),
    points: REWARD_POINTS.LISTING_CREATED,
    source: 'listing',
    referenceId: product._id.toString(),
    description: `Created crop listing via AgriBot: ${product.title}`,
    idempotencyKey: `listing-${product._id.toString()}`,
  }).catch(() => undefined);

  return {
    id: product._id.toString(),
    title: product.title,
    category: product.category,
    quantity: product.quantity,
    unit: product.quantityUnit,
    expectedPrice: product.expectedPrice,
    minimumPrice: product.minimumPrice,
    location: product.location,
    url: `/products/${product._id.toString()}`,
    rewardCredited: REWARD_POINTS.LISTING_CREATED,
  };
}

export async function getRewardBalance(userId: string) {
  const [reward, recentLedger] = await Promise.all([
    Reward.findOne({ userId }).lean(),
    RewardLedger.find({ userId }).sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  return {
    availablePoints: reward?.availablePoints ?? 0,
    totalPoints: reward?.totalPoints ?? 0,
    redeemedPoints: reward?.redeemedPoints ?? 0,
    tier: reward?.tier ?? 'bronze',
    recentActivity: recentLedger.map((l) => ({
      type: l.type,
      points: l.points,
      source: l.source,
      description: l.description,
      date: l.createdAt,
    })),
  };
}

export async function getEquipmentOffers() {
  const items = await Equipment.find({ inStock: true })
    .sort({ isSponsoredOffer: -1, ratings: -1 })
    .limit(6)
    .lean();

  return items.map((e) => ({
    id: e._id.toString(),
    name: e.name,
    category: e.category,
    brand: e.brand,
    price: e.price,
    discountedPrice: e.discountedPrice,
    maxRewardPointsUsable: e.maxRewardPointsUsable,
    isSponsoredOffer: e.isSponsoredOffer,
    sponsorTag: e.sponsorTag || '',
    stockQuantity: e.stockQuantity,
  }));
}

export async function getTransactionHistory(userId: string) {
  const txns = await Transaction.find({
    $or: [{ farmerId: userId }, { buyerId: userId }],
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('productId', 'title category')
    .lean();

  return txns.map((t) => {
    const prod = t.productId as unknown as { title?: string; category?: string } | null;
    return {
      id: t._id.toString(),
      orderId: t.orderId,
      crop: prod?.title || prod?.category || 'Crop Order',
      quantity: t.quantity,
      agreedPrice: t.agreedPrice,
      totalAmount: t.totalAmount,
      orderStatus: t.orderStatus,
      paymentStatus: t.paymentStatus,
      settlementStatus: t.settlementStatus,
      createdAt: t.createdAt,
    };
  });
}

export function getPlatformHelp(topic: string) {
  const lower = topic.toLowerCase();
  const guides: Array<{ keywords: RegExp; title: string; steps: string[]; route: string }> = [
    {
      keywords: /register|signup|account|otp/,
      title: 'Free Farmer Registration',
      steps: [
        'Open Register as Farmer (/register/farmer).',
        'Enter your 10-digit Indian mobile number, verify the SMS OTP, and set a password.',
        'Fill in your location, farming details, and preferred language (22 Indian languages supported).',
        'Receive +100 registration + 150 profile completion reward points.',
      ],
      route: '/register/farmer',
    },
    {
      keywords: /post|list|create|sell|image|photo|auction|expected price/,
      title: 'Create Crop Listing & Start Live Auction',
      steps: [
        'Go to Create Crop Listing (/farmer/create-listing) or ask AgriBot: "I want to sell rice".',
        'Enter crop category, quantity, grade (A/B/C), harvest date, expected price, and minimum price.',
        'Upload crop photos and publish — verified buyers can immediately place live bids.',
      ],
      route: '/farmer/create-listing',
    },
    {
      keywords: /bid|accept|compare/,
      title: 'Compare & Accept Buyer Bids',
      steps: [
        'Open My Listings (/farmer/listings) and click on any active crop listing.',
        'Review all live buyer bids (price, quantity, buyer name).',
        'Click "Accept Bid" on your chosen bid — the auction closes and an order is created.',
      ],
      route: '/farmer/listings',
    },
    {
      keywords: /pay|payment|transaction|history|receipt|settlement|money/,
      title: 'Payments, Settlement & Transaction History',
      steps: [
        'Once you accept a bid, the buyer pays securely via Wallet or Razorpay.',
        'Track order status (Bid Accepted → Payment Completed → Ready for Pickup → Delivered → Completed) in Transactions (/transactions).',
        'After delivery and settlement, click "Mark Completed" to finalize.',
      ],
      route: '/transactions',
    },
    {
      keywords: /reward|point|redeem|equipment|tool|shop|discount/,
      title: 'Farmer Rewards & Equipment Marketplace',
      steps: [
        'Check your points and ledger in Rewards (/rewards).',
        'Browse tractors, sprayers, seeds, and irrigation tools in Equipment Shop (/equipment).',
        'Redeem your earned points at checkout for instant equipment discounts.',
      ],
      route: '/equipment',
    },
  ];

  const matched = guides.find((g) => g.keywords.test(lower)) || guides[1];
  return matched;
}

export function getFertilizerAdvice(crop: string) {
  const normalized = crop.trim().toLowerCase();
  const guides: Record<string, { npk: string; organic: string; schedule: string; tip: string }> = {
    tomato: {
      npk: 'Balanced NPK 100:60:60 kg/hectare (split Nitrogen in 3 doses: basal, 25 days, and flowering).',
      organic: '15-20 tonnes/ha well-decomposed FYM/compost + Neem cake before transplanting.',
      schedule: 'Apply full Phosphorus & Potash at basal stage; top-dress Urea at 25 and 45 days after transplanting.',
      tip: 'Calcium Nitrate foliar spray at flowering helps prevent blossom-end rot. Always confirm with your local soil health card.',
    },
    rice: {
      npk: 'NPK 100:50:50 kg/hectare (or 120:60:60 for high-yielding varieties).',
      organic: 'Green manure (Dhaincha) or 10 tonnes/ha FYM incorporated before puddling, plus Zinc Sulphate 25 kg/ha if deficient.',
      schedule: '50% N + 100% P & K at transplanting; 25% N at active tillering; 25% N at panicle initiation.',
      tip: 'Avoid over-applying Urea during cloudy weather to reduce blast & leaf folder risk.',
    },
    onion: {
      npk: 'NPK 100:50:50 kg/hectare plus Sulphur 30 kg/ha for better bulb quality and pungency.',
      organic: '20 tonnes/ha well-rotted FYM + Trichoderma enriched compost.',
      schedule: '50% N + 100% P, K, S at planting; remaining 50% N at 30 and 45 days after transplanting.',
      tip: 'Stop Nitrogen application 25 days before harvest to improve storage shelf life.',
    },
    potato: {
      npk: 'NPK 120:80:100 kg/hectare.',
      organic: '20 tonnes/ha FYM at land preparation.',
      schedule: '50% N + 100% P & K at planting; remaining 50% N during earthing-up at 30 days.',
      tip: 'Potash improves tuber size and starch content.',
    },
    wheat: {
      npk: 'NPK 120:60:40 kg/hectare.',
      organic: '8-10 tonnes/ha compost/FYM.',
      schedule: '50% N + 100% P & K at sowing; 50% N at first irrigation (CRI stage, 21 days).',
      tip: 'If soil test shows Zinc deficiency, apply 25 kg/ha Zinc Sulphate.',
    },
  };

  const entry = guides[normalized] || {
    npk: 'General balanced NPK based on your local Soil Health Card (typically N:P:K 80:40:40 kg/hectare for field crops).',
    organic: '10-15 tonnes/ha well-decomposed compost/FYM + Vermicompost.',
    schedule: 'Apply Phosphorus & Potash as basal dose at sowing/planting; split Nitrogen into 2-3 doses during vegetative & flowering stages.',
    tip: 'Please share your exact crop name and soil type (red/black/loamy) for a more tailored recommendation.',
  };

  return {
    crop,
    ...entry,
    soilNote: 'For exact dosage, test your soil at the nearest Krishi Vigyan Kendra (KVK) or Soil Health Card center.',
  };
}

export function getCropDiseaseAdvice(crop: string) {
  return {
    crop,
    steps: [
      `Inspect the underside of ${crop} leaves for spots, yellowing, curling, or insects early in the morning.`,
      'Remove and safely destroy heavily infected leaves away from the field.',
      'Use yellow/blue sticky traps and Neem oil (1500 ppm, 3-5 ml/litre water) as a first-line organic measure.',
      'Ensure proper spacing and avoid overhead irrigation late in the evening to prevent fungal blight.',
      'For severe fungal or viral symptoms, consult your local Krishi Vigyan Kendra (KVK) agronomist before spraying chemical pesticides.',
    ],
  };
}

export async function searchAgriculturalWeb(query: string): Promise<{
  available: boolean;
  sourceName?: string;
  sourceUrl?: string;
  summary?: string;
}> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3500);
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return { available: false };
    const data = (await res.json()) as {
      AbstractText?: string;
      AbstractSource?: string;
      AbstractURL?: string;
    };
    if (data.AbstractText && data.AbstractText.trim().length > 0) {
      return {
        available: true,
        sourceName: data.AbstractSource || 'Web Reference',
        sourceUrl: data.AbstractURL || undefined,
        summary: data.AbstractText.trim().slice(0, 500),
      };
    }
    return { available: false };
  } catch {
    return { available: false };
  } finally {
    clearTimeout(timeout);
  }
}

export async function getBuyerSummary(userId: string) {
  const [user, buyerProfile, wallet, myBids, myPurchases, activeListings] = await Promise.all([
    User.findById(userId).select('name phone role language').lean(),
    BuyerProfile.findOne({ userId }).lean(),
    Wallet.findOne({ userId }).lean(),
    Bid.find({ buyerId: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('productId', 'title category expectedPrice')
      .lean(),
    Transaction.find({ buyerId: userId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('productId', 'title')
      .lean(),
    Product.find({ status: { $in: ['active', 'bidding'] } })
      .sort({ createdAt: -1 })
      .limit(5)
      .select('title category quantity quantityUnit expectedPrice location')
      .lean(),
  ]);

  return {
    buyer: user
      ? {
          name: user.name,
          companyName: buyerProfile?.companyName,
          businessType: buyerProfile?.businessType,
        }
      : null,
    walletBalance: wallet?.balance ?? 0,
    recentBids: myBids.map((b) => ({
      cropTitle: (b.productId as { title?: string })?.title || 'Produce',
      bidAmount: b.amount,
      status: b.status,
    })),
    recentPurchases: myPurchases.map((t) => ({
      orderId: t.orderId,
      cropTitle: (t.productId as { title?: string })?.title || 'Produce',
      totalAmount: t.totalAmount,
      paymentStatus: t.paymentStatus,
      orderStatus: t.orderStatus,
    })),
    marketplaceAvailableCount: activeListings.length,
    sampleMarketplaceCrops: activeListings.slice(0, 4).map((p) => ({
      title: p.title,
      category: p.category,
      quantity: `${p.quantity} ${p.quantityUnit}`,
      expectedPrice: p.expectedPrice,
      location: p.location,
    })),
  };
}

export async function getAdminPlatformSummary() {
  const [farmersCount, buyersCount, activeListingsCount, activeBidsCount, totalTransactions, equipmentCount] =
    await Promise.all([
      User.countDocuments({ role: 'farmer' }),
      User.countDocuments({ role: 'buyer' }),
      Product.countDocuments({ status: { $in: ['active', 'bidding'] } }),
      Bid.countDocuments({ status: 'active' }),
      Transaction.countDocuments(),
      Equipment.countDocuments(),
    ]);

  return {
    registeredFarmers: farmersCount,
    registeredBuyers: buyersCount,
    activeListings: activeListingsCount,
    activeBids: activeBidsCount,
    totalTransactions,
    equipmentCount,
  };
}

