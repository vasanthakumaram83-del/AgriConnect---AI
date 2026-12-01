import crypto from 'crypto';
import { env } from '../config/env';
import { BadRequestError } from '../utils/errors';

interface OtpRecord {
  otpHash: string;
  providerManaged: boolean;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

interface HourlyRateRecord {
  count: number;
  windowStart: number;
}

interface VerifiedPhoneRecord {
  verifiedAt: number;
  expiresAt: number;
}

const otpStore = new Map<string, OtpRecord>();
const hourlySendStore = new Map<string, HourlyRateRecord>();
const verifiedPhones = new Map<string, VerifiedPhoneRecord>();

const RESEND_COOLDOWN_MS = 30 * 1000;          // 30 seconds
const OTP_EXPIRY_MS = 5 * 60 * 1000;           // 5 minutes
const VERIFIED_SESSION_MS = 20 * 60 * 1000;    // 20 minutes to complete registration
const MAX_ATTEMPTS = 5;
const HOURLY_WINDOW_MS = 60 * 60 * 1000;
const MAX_SENDS_PER_HOUR = 5;

export function normalizeIndianPhone(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[\s\-()]/g, '');
  let digits = cleaned;
  if (digits.startsWith('+91')) {
    digits = digits.slice(3);
  } else if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(phone: string): boolean {
  const normalized = normalizeIndianPhone(phone);
  return /^[6-9]\d{9}$/.test(normalized);
}

function hashOtp(phone: string, otp: string): string {
  return crypto.createHash('sha256').update(`${phone}:${otp}`).digest('hex');
}

type OtpModeType = 'mock' | 'demo' | 'production';

function getOtpMode(): OtpModeType {
  if (env.nodeEnv === 'test') return 'mock';
  if (env.otpMode === 'development' || env.otpMode === 'mock') return 'mock';
  if (env.otpMode === 'demo') return 'demo';
  return 'production';
}

function mapFast2SmsError(providerMsg?: string): string {
  if (!providerMsg) return 'SMS delivery failed. Please try again.';
  if (/balance|credit|insufficient/i.test(providerMsg)) {
    return 'SMS provider balance is insufficient. Please recharge your Fast2SMS wallet.';
  }
  if (/invalid.*key|authorization/i.test(providerMsg)) {
    return 'SMS API key is invalid. Please check FAST2SMS_API_KEY in server/.env.';
  }
  if (/otp_id|template|dlt/i.test(providerMsg)) {
    return 'Fast2SMS Smart OTP / DLT template is invalid or not approved. Check FAST2SMS_OTP_ID in server/.env.';
  }
  if (/number|mobile/i.test(providerMsg)) {
    return 'Invalid mobile number format. Enter a valid 10-digit Indian mobile number.';
  }
  return `SMS delivery failed: ${providerMsg}`;
}

/**
 * Send OTP via Fast2SMS.
 * - Default ('otp'): Official Fast2SMS Smart OTP Send endpoint (/dev/otp/send) using FAST2SMS_OTP_ID.
 * - Optional ('dlt'): DLT-approved template via /dev/bulkV2 using FAST2SMS_SENDER_ID + FAST2SMS_MESSAGE_ID.
 */
async function sendViaFast2Sms(phone: string, localOtp: string): Promise<'smart_otp' | 'dlt'> {
  if (!env.fast2smsApiKey) {
    throw new BadRequestError(
      'SMS OTP service is not configured. Please set FAST2SMS_API_KEY in server/.env — get your key at https://www.fast2sms.com/',
      'SMS_NOT_CONFIGURED'
    );
  }

  if (env.fast2smsRoute === 'q') {
    throw new BadRequestError(
      'Promotional/Quick SMS route (q) is not permitted for authentication OTPs. Set FAST2SMS_ROUTE=otp or FAST2SMS_ROUTE=dlt in server/.env.',
      'SMS_INVALID_ROUTE'
    );
  }

  let endpoint: string;
  let payload: Record<string, string | number>;
  let modeUsed: 'smart_otp' | 'dlt';

  if (env.fast2smsRoute === 'dlt') {
    if (!env.fast2smsSenderId || !env.fast2smsMessageId) {
      throw new BadRequestError(
        'DLT route requires FAST2SMS_SENDER_ID and FAST2SMS_MESSAGE_ID in server/.env. Configure them in your Fast2SMS DLT Manager.',
        'SMS_DLT_NOT_CONFIGURED'
      );
    }
    endpoint = 'https://www.fast2sms.com/dev/bulkV2';
    payload = {
      route: 'dlt',
      sender_id: env.fast2smsSenderId,
      message: env.fast2smsMessageId,
      variables_values: localOtp,
      numbers: phone,
    };
    modeUsed = 'dlt';
  } else if (env.fast2smsRoute === 'otp') {
    if (!env.fast2smsOtpId) {
      throw new BadRequestError(
        'Fast2SMS Smart OTP Template ID (FAST2SMS_OTP_ID) is missing in server/.env. Create a Smart OTP template in your Fast2SMS dashboard and add FAST2SMS_OTP_ID.',
        'SMS_OTP_ID_MISSING'
      );
    }
    endpoint = 'https://www.fast2sms.com/dev/otp/send';
    payload = {
      mobile: phone,
      otp_id: env.fast2smsOtpId,
      otp_length: 6,
      otp_expiry: 5,
    };
    modeUsed = 'smart_otp';
  } else {
    throw new BadRequestError(
      `Unsupported FAST2SMS_ROUTE "${env.fast2smsRoute}". Use "otp" (Smart OTP) or "dlt".`,
      'SMS_INVALID_ROUTE'
    );
  }

  let response: Response;
  let data: { return?: boolean; message?: string | string[]; status_code?: number } = {};

  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        authorization: env.fast2smsApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    data = (await response.json().catch(() => ({}))) as typeof data;
  } catch (networkErr) {
    const errObj = networkErr as Error;
    console.error('[OTP] Fast2SMS network error:', errObj.message);
    const isTimeout = errObj.name === 'TimeoutError' || errObj.name === 'AbortError';
    throw new BadRequestError(
      isTimeout
        ? 'SMS provider request timed out. Please try again.'
        : 'Could not reach SMS provider. Please check your internet connection and try again.',
      isTimeout ? 'SMS_NETWORK_TIMEOUT' : 'SMS_NETWORK_ERROR'
    );
  }

  if (!response.ok || !data.return) {
    const providerMsg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
    console.error(`[OTP] Fast2SMS delivery failed (HTTP ${response.status}): ${providerMsg || 'Unknown error'}`);
    throw new BadRequestError(mapFast2SmsError(providerMsg), 'SMS_DELIVERY_FAILED');
  }

  return modeUsed;
}

/**
 * Verify OTP via Fast2SMS Smart OTP Verify endpoint (/dev/otp/verify).
 */
async function verifyViaFast2SmsSmartOtp(phone: string, otp: string): Promise<{ ok: boolean; message?: string }> {
  let response: Response;
  let data: { return?: boolean; message?: string | string[] } = {};

  try {
    response = await fetch('https://www.fast2sms.com/dev/otp/verify', {
      method: 'POST',
      headers: {
        authorization: env.fast2smsApiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        mobile: phone,
        otp: otp.trim(),
      }),
      signal: AbortSignal.timeout(10000),
    });
    data = (await response.json().catch(() => ({}))) as typeof data;
  } catch (networkErr) {
    const errObj = networkErr as Error;
    console.error('[OTP] Fast2SMS verify network error:', errObj.message);
    const isTimeout = errObj.name === 'TimeoutError' || errObj.name === 'AbortError';
    throw new BadRequestError(
      isTimeout
        ? 'OTP verification request timed out. Please try again.'
        : 'Could not reach SMS provider to verify OTP. Please try again.',
      isTimeout ? 'SMS_NETWORK_TIMEOUT' : 'SMS_NETWORK_ERROR'
    );
  }

  const providerMsg = Array.isArray(data.message) ? data.message.join(', ') : data.message;
  if (!response.ok || !data.return) {
    return { ok: false, message: providerMsg };
  }
  return { ok: true };
}

export async function requestOtp(rawPhone: string): Promise<{
  sent: boolean;
  mode: 'development_mock' | 'demo' | 'production_provider';
  provider: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
  maskedPhone: string;
  devHint?: string;
  demoOtp?: string;
}> {
  const phone = normalizeIndianPhone(rawPhone);
  if (!isValidIndianMobile(phone)) {
    throw new BadRequestError(
      'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.',
      'INVALID_PHONE'
    );
  }

  const now = Date.now();
  const existing = otpStore.get(phone);

  if (existing && now - existing.lastSentAt < RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
    throw new BadRequestError(`Please wait ${waitSec} seconds before requesting another OTP.`, 'OTP_COOLDOWN');
  }

  const hourly = hourlySendStore.get(phone);
  if (hourly && now - hourly.windowStart < HOURLY_WINDOW_MS) {
    if (hourly.count >= MAX_SENDS_PER_HOUR) {
      throw new BadRequestError(
        'Too many OTP requests for this mobile number. Please try again after 1 hour.',
        'OTP_HOURLY_LIMIT'
      );
    }
  } else {
    hourlySendStore.set(phone, { count: 0, windowStart: now });
  }

  const mode = getOtpMode();
  const otp = mode === 'mock' ? '123456' : crypto.randomInt(100000, 1000000).toString();

  const record: OtpRecord = {
    otpHash: hashOtp(phone, otp),
    providerManaged: false,
    expiresAt: now + OTP_EXPIRY_MS,
    attempts: 0,
    lastSentAt: now,
  };

  otpStore.set(phone, record);
  verifiedPhones.delete(phone);

  const maskedPhone = `${phone.slice(0, 2)}XXXXXX${phone.slice(-2)}`;
  const hourlyRecord = hourlySendStore.get(phone)!;

  if (mode === 'production') {
    try {
      const sentMode = await sendViaFast2Sms(phone, otp);
      if (sentMode === 'smart_otp') {
        record.providerManaged = true;
        record.otpHash = '';
      }
    } catch (err) {
      otpStore.delete(phone);
      throw err;
    }
    hourlyRecord.count += 1;
    return {
      sent: true,
      mode: 'production_provider',
      provider: 'fast2sms',
      expiresInSeconds: OTP_EXPIRY_MS / 1000,
      cooldownSeconds: RESEND_COOLDOWN_MS / 1000,
      maskedPhone,
    };
  }

  if (mode === 'demo') {
    hourlyRecord.count += 1;
    return {
      sent: true,
      mode: 'demo',
      provider: 'demo',
      expiresInSeconds: OTP_EXPIRY_MS / 1000,
      cooldownSeconds: RESEND_COOLDOWN_MS / 1000,
      maskedPhone,
      demoOtp: otp,
      devHint: `⚡ DEMO MODE — Your OTP is: ${otp} (No SMS sent)`,
    };
  }

  hourlyRecord.count += 1;
  return {
    sent: true,
    mode: 'development_mock',
    provider: 'mock',
    expiresInSeconds: OTP_EXPIRY_MS / 1000,
    cooldownSeconds: RESEND_COOLDOWN_MS / 1000,
    maskedPhone,
    devHint: '🔧 Development Mode — Use OTP: 123456',
  };
}

export async function verifyOtp(rawPhone: string, otp: string, markVerifiedForRegistration = true): Promise<boolean> {
  const phone = normalizeIndianPhone(rawPhone);
  const now = Date.now();
  const mode = getOtpMode();

  if (mode === 'mock' && otp === '123456') {
    otpStore.delete(phone);
    if (markVerifiedForRegistration) {
      verifiedPhones.set(phone, { verifiedAt: now, expiresAt: now + VERIFIED_SESSION_MS });
    }
    return true;
  }

  const record = otpStore.get(phone);
  if (!record) {
    throw new BadRequestError(
      'No active OTP found for this number. Please request a new OTP.',
      'OTP_NOT_FOUND'
    );
  }

  if (now > record.expiresAt) {
    otpStore.delete(phone);
    throw new BadRequestError('OTP has expired. Please request a new one.', 'OTP_EXPIRED');
  }

  if (record.attempts >= MAX_ATTEMPTS) {
    otpStore.delete(phone);
    throw new BadRequestError(
      'Maximum OTP verification attempts exceeded. Please request a new OTP.',
      'OTP_MAX_ATTEMPTS'
    );
  }

  record.attempts += 1;

  if (record.providerManaged) {
    const verifyResult = await verifyViaFast2SmsSmartOtp(phone, otp);
    if (!verifyResult.ok) {
      const remaining = MAX_ATTEMPTS - record.attempts;
      if (remaining <= 0) {
        otpStore.delete(phone);
        throw new BadRequestError(
          'Maximum OTP verification attempts exceeded. Please request a new OTP.',
          'OTP_MAX_ATTEMPTS'
        );
      }
      if (verifyResult.message && /expir/i.test(verifyResult.message)) {
        otpStore.delete(phone);
        throw new BadRequestError('OTP has expired. Please request a new one.', 'OTP_EXPIRED');
      }
      throw new BadRequestError(
        verifyResult.message
          ? `${verifyResult.message} (${remaining} attempt(s) remaining)`
          : `Incorrect OTP. ${remaining} attempt(s) remaining.`,
        'OTP_INVALID'
      );
    }
  } else if (record.otpHash !== hashOtp(phone, otp.trim())) {
    const remaining = MAX_ATTEMPTS - record.attempts;
    if (remaining <= 0) {
      otpStore.delete(phone);
      throw new BadRequestError(
        'Maximum OTP verification attempts exceeded. Please request a new OTP.',
        'OTP_MAX_ATTEMPTS'
      );
    }
    throw new BadRequestError(`Incorrect OTP. ${remaining} attempt(s) remaining.`, 'OTP_INVALID');
  }

  otpStore.delete(phone);

  if (markVerifiedForRegistration) {
    verifiedPhones.set(phone, { verifiedAt: now, expiresAt: now + VERIFIED_SESSION_MS });
  }

  return true;
}

export async function consumeRegistrationVerification(rawPhone: string, otp?: string): Promise<boolean> {
  const phone = normalizeIndianPhone(rawPhone);
  const now = Date.now();

  const verified = verifiedPhones.get(phone);
  if (verified) {
    verifiedPhones.delete(phone);
    if (now <= verified.expiresAt) {
      return true;
    }
  }

  if (otp) {
    return verifyOtp(phone, otp, false);
  }

  if (env.nodeEnv === 'test') {
    return true;
  }

  throw new BadRequestError(
    'Please verify your mobile number with OTP before completing registration.',
    'OTP_REQUIRED'
  );
}

export function clearOtpStateForTest(rawPhone?: string): void {
  if (env.nodeEnv !== 'test') return;
  if (rawPhone) {
    const phone = normalizeIndianPhone(rawPhone);
    otpStore.delete(phone);
    hourlySendStore.delete(phone);
    verifiedPhones.delete(phone);
  } else {
    otpStore.clear();
    hourlySendStore.clear();
    verifiedPhones.clear();
  }
}
