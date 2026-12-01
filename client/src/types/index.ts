export type UserRole = 'farmer' | 'buyer' | 'admin';

export interface User {
  _id: string;
  id: string;
  name: string;
  phone: string;
  email?: string;
  role: UserRole;
  language: string;
  isVerified: boolean;
  isPhoneVerified: boolean;
  isActive?: boolean;
  isDemo?: boolean;
}

export interface FarmerProfile {
  _id: string;
  userId: string;
  state: string;
  district: string;
  village: string;
  farmingExperience: number;
  primaryCrops: string[];
  landSize?: string;
  profileComplete: boolean;
  verificationStatus: string;
  rating: number;
  totalSales: number;
}

export interface BuyerProfile {
  _id: string;
  userId: string;
  companyName: string;
  businessType: string;
  address: string;
  state?: string;
  district?: string;
  gstNumber?: string;
  verificationStatus: string;
  rating: number;
  totalPurchases: number;
}

export interface Product {
  _id: string;
  farmerId: { _id: string; name: string; phone: string; isVerified?: boolean } | string;
  title: string;
  category: string;
  description: string;
  quantity: number;
  quantityUnit: 'kg' | 'quintal' | 'ton';
  qualityGrade: 'A' | 'B' | 'C';
  harvestDate: string;
  location: string;
  state: string;
  district: string;
  images: string[];
  expectedPrice: number;
  minimumPrice: number;
  currentHighestBid: number;
  highestBidderId?: string;
  totalBids: number;
  status: 'draft' | 'active' | 'bidding' | 'bid_accepted' | 'sold' | 'expired' | 'cancelled';
  expiresAt: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface Bid {
  _id: string;
  productId: Product | string;
  buyerId: { _id: string; name: string; phone: string } | string;
  amount: number;
  quantity: number;
  message?: string;
  deliveryRequirement?: string;
  status: 'active' | 'outbid' | 'accepted' | 'rejected' | 'cancelled' | 'expired';
  createdAt: string;
}

export interface TransactionStatusHistory {
  status: string;
  actorRole: 'farmer' | 'buyer' | 'admin' | 'system';
  note?: string;
  timestamp: string;
}

export interface Transaction {
  _id: string;
  orderId: string;
  transactionNumber: string;
  receiptNumber?: string;
  productId: {
    _id: string;
    title: string;
    category: string;
    quantity: number;
    quantityUnit: string;
    location: string | { state?: string; district?: string };
  };
  farmerId: { _id: string; name: string; phone: string; email?: string };
  buyerId: { _id: string; name: string; phone: string; email?: string };
  bidId: string | { _id: string; amount: number; quantity: number; status: string };
  agreedPrice: number;
  quantity: number;
  totalAmount: number;
  platformFee: number;
  farmerAmount: number;
  status: string;
  orderStatus:
    | 'bid_accepted'
    | 'payment_pending'
    | 'payment_completed'
    | 'order_confirmed'
    | 'ready_for_pickup'
    | 'in_transit'
    | 'delivered'
    | 'completed'
    | 'cancelled'
    | 'refunded';
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded';
  paymentMethod?: 'wallet' | 'razorpay' | 'razorpay_sandbox_sim';
  paymentOrderId?: string;
  paymentReference?: string;
  paymentVerifiedAt?: string;
  paymentDeadline?: string;
  deliveryStatus: 'pending' | 'ready_for_pickup' | 'in_transit' | 'delivered' | 'cancelled';
  dispatchedAt?: string;
  deliveredAt?: string;
  deliveryConfirmedByBuyer?: boolean;
  deliveryNotes?: string;
  settlementStatus: 'pending' | 'processing' | 'settled' | 'failed';
  settlementReference?: string;
  settledAt?: string;
  settlementNotes?: string;
  refundStatus?: 'none' | 'requested' | 'refunded';
  refundReference?: string;
  refundedAt?: string;
  statusHistory?: TransactionStatusHistory[];
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Wallet {
  _id: string;
  userId: string;
  balance: number;
  totalDeposited: number;
  totalSpent: number;
  lastTransactionAt?: string;
}

export interface WalletLedgerEntry {
  _id: string;
  type: 'credit' | 'debit';
  amount: number;
  previousBalance: number;
  newBalance: number;
  description: string;
  referenceId: string;
  referenceType: string;
  status: string;
  createdAt: string;
}

export interface Reward {
  _id: string;
  totalPoints: number;
  availablePoints: number;
  redeemedPoints: number;
  tier: 'bronze' | 'silver' | 'gold' | 'platinum';
}

export interface RewardLedgerEntry {
  _id: string;
  type: 'earned' | 'redeemed' | 'expired';
  points: number;
  source: string;
  description: string;
  createdAt: string;
}

export interface Equipment {
  _id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  discountedPrice: number;
  images: string[];
  seller: string;
  brand: string;
  isSponsoredOffer: boolean;
  sponsorTag?: string;
  inStock: boolean;
  stockQuantity: number;
  ratings: number;
  reviewCount: number;
  specifications: Record<string, string>;
  maxRewardPointsUsable: number;
}

export interface AppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
  bcp47?: string;
  rtl?: boolean;
  sampleGreeting?: string;
  sttSupported: boolean;
  ttsSupported: boolean;
}
