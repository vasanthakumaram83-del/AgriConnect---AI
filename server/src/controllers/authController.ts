import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as authService from '../services/authService';
import * as otpService from '../services/otpService';
import { FarmerProfile } from '../models/FarmerProfile';
import { BuyerProfile } from '../models/BuyerProfile';
import { User } from '../models/User';
import { creditRewardPoints } from '../services/rewardService';
import { REWARD_POINTS } from '../utils/constants';

export async function requestOtpHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const normalizedPhone = otpService.normalizeIndianPhone(req.body.phone);
    const existingUser = await User.findOne({
      $or: [{ phone: normalizedPhone }, { phone: req.body.phone.trim() }],
    });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        error: 'This mobile number is already registered. Please sign in using your mobile number and password.',
        code: 'PHONE_ALREADY_REGISTERED',
      });
    }

    const result = await otpService.requestOtp(normalizedPhone);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function verifyOtpHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const normalizedPhone = otpService.normalizeIndianPhone(req.body.phone);
    const verified = await otpService.verifyOtp(normalizedPhone, req.body.otp, true);
    if (verified) {
      await User.findOneAndUpdate({ phone: normalizedPhone }, { isPhoneVerified: true });
    }
    res.json({ success: true, data: { verified } });
  } catch (err) {
    next(err);
  }
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.registerUser(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authService.loginUser(req.body.phone, req.body.password);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const tokens = await authService.refreshAccessToken(req.body.refreshToken);
    res.json({ success: true, data: tokens });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    let profile = null;
    if (user.role === 'farmer') {
      profile = await FarmerProfile.findOne({ userId: user._id });
    } else if (user.role === 'buyer') {
      profile = await BuyerProfile.findOne({ userId: user._id });
    }
    res.json({
      success: true,
      data: {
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
        profile,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateLanguage(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user!._id,
      { language: req.body.language },
      { new: true }
    );
    res.json({ success: true, data: { language: user?.language } });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    if (req.body.name || req.body.email || req.body.language) {
      await User.findByIdAndUpdate(user._id, {
        ...(req.body.name && { name: req.body.name }),
        ...(req.body.email && { email: req.body.email }),
        ...(req.body.language && { language: req.body.language }),
      });
    }

    let profile = null;
    if (user.role === 'farmer') {
      profile = await FarmerProfile.findOneAndUpdate(
        { userId: user._id },
        {
          ...(req.body.state && { state: req.body.state }),
          ...(req.body.district && { district: req.body.district }),
          ...(req.body.village !== undefined && { village: req.body.village }),
          ...(req.body.farmingExperience !== undefined && { farmingExperience: req.body.farmingExperience }),
          ...(req.body.primaryCrops && { primaryCrops: req.body.primaryCrops }),
          ...(req.body.landSize && { landSize: req.body.landSize }),
          profileComplete: true,
        },
        { new: true }
      );

      await creditRewardPoints({
        userId: user._id,
        points: REWARD_POINTS.PROFILE_COMPLETE,
        source: 'profile_complete',
        description: 'Completed farmer profile details',
        idempotencyKey: `profile-${user._id.toString()}`,
      });
    } else if (user.role === 'buyer') {
      profile = await BuyerProfile.findOneAndUpdate(
        { userId: user._id },
        {
          ...(req.body.companyName && { companyName: req.body.companyName }),
          ...(req.body.businessType && { businessType: req.body.businessType }),
          ...(req.body.address && { address: req.body.address }),
          ...(req.body.state && { state: req.body.state }),
          ...(req.body.district && { district: req.body.district }),
          ...(req.body.gstNumber && { gstNumber: req.body.gstNumber }),
        },
        { new: true }
      );
    }

    res.json({ success: true, data: { profile } });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await User.findByIdAndUpdate(req.user!._id, { $unset: { refreshToken: 1 } });
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}
