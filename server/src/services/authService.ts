import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, IUser } from '../models/User';
import { FarmerProfile } from '../models/FarmerProfile';
import { BuyerProfile } from '../models/BuyerProfile';
import { getOrCreateWallet } from './walletService';
import { creditRewardPoints } from './rewardService';
import { consumeRegistrationVerification, normalizeIndianPhone } from './otpService';
import { createNotification } from './notificationService';
import { AuditLog } from '../models/AuditLog';
import { BadRequestError, ConflictError, UnauthorizedError } from '../utils/errors';
import { BUYER_TYPES, REWARD_POINTS } from '../utils/constants';

function generateTokens(user: IUser) {
  const payload = { userId: user._id.toString(), role: user.role };
  const accessToken = jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'] });
  const refreshToken = jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn as jwt.SignOptions['expiresIn'],
  });
  return { accessToken, refreshToken };
}

export async function registerUser(input: {
  name: string;
  phone: string;
  password: string;
  role: 'farmer' | 'buyer';
  email?: string;
  language?: string;
  otp?: string;
  // Farmer fields
  state?: string;
  district?: string;
  village?: string;
  farmingExperience?: number;
  primaryCrops?: string[];
  // Buyer fields
  companyName?: string;
  businessType?: (typeof BUYER_TYPES)[number];
  address?: string;
  gstNumber?: string;
}) {
  const normalizedPhone = normalizeIndianPhone(input.phone);
  const existingPhone = await User.findOne({
    $or: [{ phone: normalizedPhone }, { phone: input.phone.trim() }],
  });
  if (existingPhone) {
    throw new ConflictError(
      'This mobile number is already registered. Please sign in using your mobile number and password.',
      'PHONE_EXISTS'
    );
  }

  if (input.email) {
    const existingEmail = await User.findOne({ email: input.email.toLowerCase() });
    if (existingEmail) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_EXISTS');
    }
  }

  const isPhoneVerified = await consumeRegistrationVerification(normalizedPhone, input.otp);

  const user = await User.create({
    name: input.name,
    phone: normalizedPhone,
    email: input.email || undefined,
    passwordHash: input.password,
    role: input.role,
    language: input.language || 'en',
    isPhoneVerified,
    isVerified: input.role === 'buyer' ? true : isPhoneVerified,
  });

  if (input.role === 'farmer') {
    const profileComplete = Boolean(input.state && input.district);
    await FarmerProfile.create({
      userId: user._id,
      state: input.state || 'Karnataka',
      district: input.district || 'Shivamogga',
      village: input.village || '',
      farmingExperience: input.farmingExperience || 0,
      primaryCrops: input.primaryCrops || [],
      profileComplete,
      verificationStatus: 'verified',
    });

    await creditRewardPoints({
      userId: user._id,
      points: REWARD_POINTS.REGISTRATION,
      source: 'registration',
      description: 'Welcome bonus for free farmer registration on AgriConnect AI',
      idempotencyKey: `reg-${user._id.toString()}`,
    });

    if (profileComplete) {
      await creditRewardPoints({
        userId: user._id,
        points: REWARD_POINTS.PROFILE_COMPLETE,
        source: 'profile_complete',
        description: 'Bonus for completing farmer profile details',
        idempotencyKey: `profile-${user._id.toString()}`,
      });
    }
  } else if (input.role === 'buyer') {
    await BuyerProfile.create({
      userId: user._id,
      companyName: input.companyName || input.name,
      businessType: input.businessType || 'retailer',
      address: input.address || 'India',
      state: input.state,
      district: input.district,
      gstNumber: input.gstNumber,
      verificationStatus: 'verified',
    });

    await getOrCreateWallet(user._id);
  }

  const tokens = generateTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  await AuditLog.create({
    userId: user._id,
    action: 'USER_REGISTERED',
    resource: 'User',
    resourceId: user._id.toString(),
    details: { role: user.role, name: user.name },
  }).catch(() => undefined);

  await createNotification({
    userId: user._id,
    type: 'system',
    title: 'Welcome to AgriConnect AI!',
    message:
      input.role === 'farmer'
        ? 'Your free farmer account is active. List your produce to receive competitive live bids!'
        : 'Your buyer account is ready. Browse crops and place live bids in the marketplace.',
    emailTemplate: 'welcome',
    emailData: { Name: user.name, Role: user.role },
  });

  return {
    user: {
      _id: user._id,
      id: user._id.toString(),
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      language: user.language,
      isVerified: user.isVerified,
      isPhoneVerified: user.isPhoneVerified,
    },
    ...tokens,
  };
}

export async function loginUser(phone: string, password: string) {
  // Try phone first (normalized and raw); if not found, try email (supports admin email login)
  const trimmed = phone.trim();
  const normalizedPhone = trimmed.includes('@') ? trimmed : normalizeIndianPhone(trimmed);
  let user = await User.findOne({
    $or: [{ phone: normalizedPhone }, { phone: trimmed }],
  }).select('+passwordHash');
  if (!user && trimmed.includes('@')) {
    user = (await User.findOne({ email: trimmed.toLowerCase() }).select('+passwordHash')) as typeof user;
  }
  if (!user) {
    throw new UnauthorizedError('Invalid mobile number or password', 'INVALID_CREDENTIALS');
  }

  if (!user.isActive) {
    throw new UnauthorizedError('Your account has been deactivated. Contact support.', 'ACCOUNT_INACTIVE');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new UnauthorizedError('Invalid mobile number or password', 'INVALID_CREDENTIALS');
  }

  const tokens = generateTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save();

  await AuditLog.create({
    userId: user._id,
    action: user.role === 'admin' ? 'ADMIN_LOGIN' : 'USER_LOGIN',
    resource: 'User',
    resourceId: user._id.toString(),
    details: { role: user.role, name: user.name, phone: user.phone },
  }).catch(() => undefined);

  return {
    user: {
      _id: user._id,
      id: user._id.toString(),
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      language: user.language,
      isVerified: user.isVerified,
      isPhoneVerified: user.isPhoneVerified,
      isDemo: user.isDemo,
    },
    ...tokens,
  };
}

export async function refreshAccessToken(refreshToken: string) {
  if (!refreshToken) {
    throw new BadRequestError('Refresh token is required');
  }

  try {
    const decoded = jwt.verify(refreshToken, env.jwtRefreshSecret) as { userId: string; role: string };
    const user = await User.findById(decoded.userId).select('+refreshToken');

    if (!user || !user.isActive || user.refreshToken !== refreshToken) {
      throw new UnauthorizedError('Invalid refresh token');
    }

    const tokens = generateTokens(user);
    user.refreshToken = tokens.refreshToken;
    await user.save();
    return tokens;
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
}
