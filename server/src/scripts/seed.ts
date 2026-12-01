import { connectDatabase, disconnectDatabase } from '../config/db';
import { User } from '../models/User';
import { FarmerProfile } from '../models/FarmerProfile';
import { BuyerProfile } from '../models/BuyerProfile';
import { Product } from '../models/Product';
import { Bid } from '../models/Bid';
import { Wallet } from '../models/Wallet';
import { WalletLedger } from '../models/WalletLedger';
import { Reward } from '../models/Reward';
import { RewardLedger } from '../models/RewardLedger';
import { Equipment } from '../models/Equipment';
import { MarketPrice } from '../models/MarketPrice';
import { Notification } from '../models/Notification';
import { Transaction } from '../models/Transaction';

async function seed() {
  await connectDatabase();
  console.log('Clearing existing database records...');

  await Promise.all([
    User.deleteMany({}),
    FarmerProfile.deleteMany({}),
    BuyerProfile.deleteMany({}),
    Product.deleteMany({}),
    Bid.deleteMany({}),
    Wallet.deleteMany({}),
    WalletLedger.deleteMany({}),
    Reward.deleteMany({}),
    RewardLedger.deleteMany({}),
    Equipment.deleteMany({}),
    MarketPrice.deleteMany({}),
    Notification.deleteMany({}),
    Transaction.deleteMany({}),
  ]);

  // 1. Admin
  await User.create({
    name: 'AgriConnect Admin',
    email: 'admin@agriconnect.com',
    phone: '9999700001',
    passwordHash: 'Admin@123',
    role: 'admin',
    language: 'en',
    isVerified: true,
    isPhoneVerified: true,
    isDemo: true,
  });

  // 2. Farmers
  const farmer1 = await User.create({
    name: 'Rajesh Kumar',
    email: 'rajesh.farmer@demo.agriconnect.ai',
    phone: '9999900001',
    passwordHash: 'Farmer@123',
    role: 'farmer',
    language: 'kn',
    isVerified: true,
    isPhoneVerified: true,
    isDemo: true,
  });
  await FarmerProfile.create({
    userId: farmer1._id,
    state: 'Karnataka',
    district: 'Shivamogga',
    village: 'Sagara',
    farmingExperience: 12,
    primaryCrops: ['Tomato', 'Rice', 'Arecanut'],
    landSize: '6 Acres',
    profileComplete: true,
    verificationStatus: 'verified',
  });

  const farmer2 = await User.create({
    name: 'Lakshmi Devi',
    email: 'lakshmi.farmer@demo.agriconnect.ai',
    phone: '9999900002',
    passwordHash: 'Farmer@123',
    role: 'farmer',
    language: 'mr',
    isVerified: true,
    isPhoneVerified: true,
    isDemo: true,
  });
  await FarmerProfile.create({
    userId: farmer2._id,
    state: 'Maharashtra',
    district: 'Nashik',
    village: 'Niphad',
    farmingExperience: 9,
    primaryCrops: ['Onion', 'Cotton'],
    landSize: '8 Acres',
    profileComplete: true,
    verificationStatus: 'verified',
  });

  const farmer3 = await User.create({
    name: 'Suresh Patel',
    email: 'suresh.farmer@demo.agriconnect.ai',
    phone: '9999900003',
    passwordHash: 'Farmer@123',
    role: 'farmer',
    language: 'gu',
    isVerified: true,
    isPhoneVerified: true,
    isDemo: true,
  });
  await FarmerProfile.create({
    userId: farmer3._id,
    state: 'Gujarat',
    district: 'Banaskantha',
    village: 'Deesa',
    farmingExperience: 15,
    primaryCrops: ['Potato', 'Wheat'],
    landSize: '10 Acres',
    profileComplete: true,
    verificationStatus: 'verified',
  });

  // 3. Buyers + Wallets
  const buyersData = [
    { name: 'Fresh Mart Retail', phone: '9999800001', company: 'Fresh Mart Pvt Ltd', type: 'retailer', state: 'Karnataka', district: 'Bengaluru' },
    { name: 'AgriTraders Co', phone: '9999800002', company: 'AgriTraders Wholesale Co', type: 'wholesaler', state: 'Karnataka', district: 'Mysuru' },
    { name: 'FoodCorp Ltd', phone: '9999800003', company: 'FoodCorp Processing Ltd', type: 'food_processor', state: 'Maharashtra', district: 'Pune' },
  ] as const;

  const buyers = [];
  for (const b of buyersData) {
    const user = await User.create({
      name: b.name,
      email: `${b.phone}@demo.agriconnect.ai`,
      phone: b.phone,
      passwordHash: 'Buyer@123',
      role: 'buyer',
      language: 'en',
      isVerified: true,
      isPhoneVerified: true,
      isDemo: true,
    });
    await BuyerProfile.create({
      userId: user._id,
      companyName: b.company,
      businessType: b.type,
      address: `${b.district}, ${b.state}`,
      state: b.state,
      district: b.district,
      verificationStatus: 'verified',
    });
    const wallet = await Wallet.create({
      userId: user._id,
      balance: 50000,
      totalDeposited: 50000,
      totalSpent: 0,
      lastTransactionAt: new Date(),
    });
    await WalletLedger.create({
      walletId: wallet._id,
      userId: user._id,
      type: 'credit',
      amount: 50000,
      previousBalance: 0,
      newBalance: 50000,
      description: 'Initial Demo Sandbox Wallet Balance',
      referenceId: `demo-init-${user._id.toString()}`,
      referenceType: 'demo_topup',
      status: 'completed',
      idempotencyKey: `demo-init-${user._id.toString()}`,
    });
    buyers.push(user);
  }

  // 4. Rewards for Farmers
  for (const f of [farmer1, farmer2, farmer3]) {
    const reward = await Reward.create({
      userId: f._id,
      totalPoints: 550,
      availablePoints: 550,
      redeemedPoints: 0,
      tier: 'silver',
    });
    await RewardLedger.create({
      rewardId: reward._id,
      userId: f._id,
      type: 'earned',
      points: 550,
      source: 'registration',
      description: 'Demo farmer welcome & profile completion bonus',
      idempotencyKey: `demo-reward-${f._id.toString()}`,
    });
  }

  // 5. Product Listings
  const prodTomato = await Product.create({
    farmerId: farmer1._id,
    title: 'Fresh Farm Grade A Tomatoes',
    category: 'Tomato',
    description: 'Hand-picked ripe hybrid tomatoes from Sagara, Karnataka. Zero middlemen, direct farm dispatch.',
    quantity: 500,
    quantityUnit: 'kg',
    qualityGrade: 'A',
    harvestDate: new Date(),
    location: 'Sagara, Shivamogga',
    state: 'Karnataka',
    district: 'Shivamogga',
    expectedPrice: 42,
    minimumPrice: 32,
    currentHighestBid: 38,
    highestBidderId: buyers[1]._id,
    totalBids: 2,
    status: 'bidding',
    isDemo: true,
  });

  await Product.create([
    {
      farmerId: farmer1._id,
      title: 'Sona Masoori Premium Rice',
      category: 'Rice',
      description: 'Aged 12-month Sona Masoori paddy rice, clean milled and moisture-tested.',
      quantity: 20,
      quantityUnit: 'quintal',
      qualityGrade: 'A',
      harvestDate: new Date(Date.now() - 5 * 86400000),
      location: 'Shivamogga APMC Belt',
      state: 'Karnataka',
      district: 'Shivamogga',
      expectedPrice: 4800,
      minimumPrice: 4200,
      currentHighestBid: 0,
      totalBids: 0,
      status: 'active',
      isDemo: true,
    },
    {
      farmerId: farmer2._id,
      title: 'Nashik Red Onions - Export Quality',
      category: 'Onion',
      description: 'Uniform medium-large red onions cured properly for long shelf life.',
      quantity: 1200,
      quantityUnit: 'kg',
      qualityGrade: 'A',
      harvestDate: new Date(Date.now() - 2 * 86400000),
      location: 'Niphad, Nashik',
      state: 'Maharashtra',
      district: 'Nashik',
      expectedPrice: 34,
      minimumPrice: 26,
      currentHighestBid: 30,
      highestBidderId: buyers[0]._id,
      totalBids: 1,
      status: 'bidding',
      isDemo: true,
    },
    {
      farmerId: farmer3._id,
      title: 'Deesa Chip-Grade Potatoes',
      category: 'Potato',
      description: 'High dry-matter potatoes ideal for food processors and wholesale markets.',
      quantity: 2,
      quantityUnit: 'ton',
      qualityGrade: 'B',
      harvestDate: new Date(Date.now() - 3 * 86400000),
      location: 'Deesa, Banaskantha',
      state: 'Gujarat',
      district: 'Banaskantha',
      expectedPrice: 24000,
      minimumPrice: 19500,
      currentHighestBid: 0,
      totalBids: 0,
      status: 'active',
      isDemo: true,
    },
    {
      farmerId: farmer2._id,
      title: 'Shankar-6 Raw Cotton Bales',
      category: 'Cotton',
      description: 'Clean long-staple cotton harvested in dry weather.',
      quantity: 15,
      quantityUnit: 'quintal',
      qualityGrade: 'A',
      harvestDate: new Date(Date.now() - 4 * 86400000),
      location: 'Nashik Rural',
      state: 'Maharashtra',
      district: 'Nashik',
      expectedPrice: 7600,
      minimumPrice: 6800,
      currentHighestBid: 0,
      totalBids: 0,
      status: 'active',
      isDemo: true,
    },
  ]);

  // 6. Initial Bids on Tomato
  await Bid.create([
    {
      productId: prodTomato._id,
      buyerId: buyers[0]._id,
      amount: 35,
      quantity: 500,
      message: 'Can pick up from farm gate within 24 hours.',
      status: 'outbid',
    },
    {
      productId: prodTomato._id,
      buyerId: buyers[1]._id,
      amount: 38,
      quantity: 500,
      message: 'Immediate digital wallet settlement.',
      status: 'active',
    },
  ]);

  // 7. Market Prices (30-day sample series for multiple crops)
  const marketRecords = [];
  const cropsConfig = [
    { crop: 'Tomato', market: 'Kolar Mandi', state: 'Karnataka', district: 'Kolar', base: 36, demand: 88 },
    { crop: 'Tomato', market: 'Bengaluru KR Market', state: 'Karnataka', district: 'Bengaluru', base: 40, demand: 92 },
    { crop: 'Onion', market: 'Lasalgaon APMC', state: 'Maharashtra', district: 'Nashik', base: 29, demand: 85 },
    { crop: 'Potato', market: 'Deesa APMC', state: 'Gujarat', district: 'Banaskantha', base: 22, demand: 76 },
    { crop: 'Rice', market: 'Shivamogga APMC', state: 'Karnataka', district: 'Shivamogga', base: 45, demand: 80 },
    { crop: 'Wheat', market: 'Indore Mandi', state: 'Madhya Pradesh', district: 'Indore', base: 28, demand: 74 },
  ];

  for (const cfg of cropsConfig) {
    for (let d = 29; d >= 0; d--) {
      const date = new Date(Date.now() - d * 86400000);
      const wave = Math.sin(d / 4) * 3 + (29 - d) * 0.12;
      const modal = Math.round((cfg.base + wave) * 100) / 100;
      marketRecords.push({
        crop: cfg.crop,
        market: cfg.market,
        state: cfg.state,
        district: cfg.district,
        minPrice: Math.round((modal - 4) * 100) / 100,
        maxPrice: Math.round((modal + 5) * 100) / 100,
        modalPrice: modal,
        unit: 'kg',
        demandIndex: Math.min(99, Math.max(40, Math.round(cfg.demand + Math.cos(d / 3) * 5))),
        date,
        source: 'Agmarknet / data.gov.in Sample Dataset',
        isSampleData: true,
      });
    }
  }
  await MarketPrice.insertMany(marketRecords);

  // 8. Equipment Products (Demo Vendors)
  await Equipment.insertMany([
    {
      name: 'Battery Operated Knapsack Sprayer (16L)',
      category: 'sprayers',
      description: '12V 8Ah rechargeable agricultural sprayer with 4 brass nozzles for uniform crop protection.',
      price: 3800,
      discountedPrice: 2950,
      seller: 'KisanTools Demo Vendor',
      brand: 'AgriPro Demo',
      isSponsoredOffer: true,
      sponsorTag: 'Sponsored Farmer Deal - 22% Off',
      stockQuantity: 40,
      ratings: 4.7,
      reviewCount: 128,
      maxRewardPointsUsable: 300,
      specifications: { Capacity: '16 Liters', Battery: '12V 8Ah Lithium', Weight: '4.8 kg' },
    },
    {
      name: 'Drip Irrigation Starter Kit (1 Acre)',
      category: 'irrigation',
      description: 'Complete inline drip irrigation kit saving up to 60% water for vegetable and orchard crops.',
      price: 14500,
      discountedPrice: 11800,
      seller: 'JalaShakti Demo Supplies',
      brand: 'AquaFarm Demo',
      isSponsoredOffer: true,
      sponsorTag: 'Water-Saver Grant Offer',
      stockQuantity: 18,
      ratings: 4.8,
      reviewCount: 89,
      maxRewardPointsUsable: 500,
      specifications: { Coverage: '1 Acre', PipeDiameter: '16mm', EmitterSpacing: '40cm' },
    },
    {
      name: 'High-Yield Hybrid Tomato Seeds (100g)',
      category: 'seeds',
      description: 'Disease-tolerant, firm-fruit hybrid tomato seeds suitable for Kharif & Rabi seasons.',
      price: 1200,
      discountedPrice: 950,
      seller: 'GreenSeed Demo Corp',
      brand: 'Nuziveedu Demo',
      isSponsoredOffer: false,
      stockQuantity: 100,
      ratings: 4.6,
      reviewCount: 210,
      maxRewardPointsUsable: 150,
      specifications: { Germination: '90%+', HarvestCycle: '65-70 days', PackSize: '100g' },
    },
    {
      name: 'NPK 19:19:19 Water Soluble Fertilizer (25 kg)',
      category: 'fertilizers',
      description: 'Balanced foliar & drip-fertigation nutrient blend for vegetative and fruiting stages.',
      price: 2400,
      discountedPrice: 1990,
      seller: 'BhoomiNutrients Demo',
      brand: 'CropCare Demo',
      isSponsoredOffer: true,
      sponsorTag: 'Exclusive Registered Farmer Price',
      stockQuantity: 75,
      ratings: 4.5,
      reviewCount: 154,
      maxRewardPointsUsable: 250,
      specifications: { Grade: '100% Water Soluble', Weight: '25 kg' },
    },
    {
      name: 'Portable Soil pH & Moisture Tester',
      category: 'tools',
      description: '3-in-1 analog soil meter measuring pH, moisture, and sunlight without batteries.',
      price: 850,
      discountedPrice: 649,
      seller: 'KisanTools Demo Vendor',
      brand: 'AgriSense Demo',
      isSponsoredOffer: false,
      stockQuantity: 90,
      ratings: 4.4,
      reviewCount: 67,
      maxRewardPointsUsable: 100,
      specifications: { ProbeLength: '20cm', BatteryRequired: 'No' },
    },
    {
      name: 'Mini Power Weeder & Tiller (5.5 HP)',
      category: 'machinery',
      description: 'Compact petrol power tiller for inter-cultivation in vegetable rows and orchards.',
      price: 34000,
      discountedPrice: 28900,
      seller: 'BharatMachinery Demo',
      brand: 'KisanCraft Demo',
      isSponsoredOffer: true,
      sponsorTag: '₹5,100 Off + Reward Points Eligible',
      stockQuantity: 10,
      ratings: 4.9,
      reviewCount: 42,
      maxRewardPointsUsable: 1000,
      specifications: { Engine: '5.5 HP 4-Stroke', TillingWidth: '45-60cm' },
    },
  ]);

  // 9. Sample Notifications
  await Notification.create([
    {
      userId: farmer1._id,
      type: 'bid_received',
      title: 'New Bid: ₹38/kg on Fresh Farm Grade A Tomatoes',
      message: 'AgriTraders Co placed a bid of ₹38/kg for 500 kg.',
      isRead: false,
    },
    {
      userId: buyers[0]._id,
      type: 'outbid',
      title: 'You were outbid on Fresh Farm Grade A Tomatoes',
      message: 'Current highest bid is ₹38/kg. Place a higher bid to win.',
      isRead: false,
    },
  ]);

  console.log('Seed completed successfully!');
  await disconnectDatabase();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
