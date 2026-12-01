import dotenv from 'dotenv';
import path from 'path';

// Resolve server/.env regardless of whether running from src/ or dist/
const envPath = path.resolve(__dirname, '../../.env');
dotenv.config({ path: envPath });

function warnIfMissing(key: string, description: string, url?: string): void {
  if (!process.env[key]) {
    console.warn(`[CONFIG] ⚠️  Missing ${key}: ${description}${url ? ` → ${url}` : ''}`);
  }
}

// Warn about missing keys on startup (only in non-test mode)
if (process.env.NODE_ENV !== 'test') {
  if (!process.env.GEMINI_API_KEY) {
    warnIfMissing('GEMINI_API_KEY', 'Required for AgriBot AI assistant', 'https://aistudio.google.com/app/apikey');
  }
  if (process.env.OTP_MODE === 'fast2sms' || process.env.NODE_ENV === 'production') {
    warnIfMissing('FAST2SMS_API_KEY', 'Required for real SMS OTP delivery', 'https://www.fast2sms.com/');
    if ((process.env.FAST2SMS_ROUTE || 'otp') !== 'dlt') {
      warnIfMissing('FAST2SMS_OTP_ID', 'Required 10-char Smart OTP Template ID from Fast2SMS panel', 'https://www.fast2sms.com/dev/otp');
    }
  }
}

export const env = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isDev: ['development', 'test'].includes(process.env.NODE_ENV || 'development'),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',

  // Database
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/agriconnect',

  // Authentication
  jwtSecret: process.env.JWT_SECRET || 'agriconnect-dev-jwt-secret-key-change-in-prod-32chars',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'agriconnect-dev-refresh-secret-key-change-in-prod-32chars',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  jwtRefreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  // Gemini AI
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  openaiApiKey: process.env.OPENAI_API_KEY || '',

  // OTP / SMS
  // 'development' = mock (OTP is 123456, shown in UI)
  // 'demo' = demo mode (random OTP shown in UI clearly labeled DEMO, no SMS sent)
  // 'fast2sms' or 'production' = real SMS via Fast2SMS API
  otpMode: process.env.OTP_MODE || (process.env.NODE_ENV === 'production' ? 'fast2sms' : 'development'),
  smsProvider: process.env.SMS_PROVIDER || 'fast2sms',
  fast2smsApiKey: process.env.FAST2SMS_API_KEY || '',
  fast2smsOtpId: process.env.FAST2SMS_OTP_ID || '',
  // 'otp' = Fast2SMS Smart OTP (/dev/otp/send & /dev/otp/verify)
  // 'dlt' = DLT-approved template route via /dev/bulkV2 (requires FAST2SMS_SENDER_ID + FAST2SMS_MESSAGE_ID)
  fast2smsRoute: (process.env.FAST2SMS_ROUTE || 'otp') as 'otp' | 'dlt' | 'q',
  fast2smsSenderId: process.env.FAST2SMS_SENDER_ID || '',
  fast2smsMessageId: process.env.FAST2SMS_MESSAGE_ID || process.env.FAST2SMS_OTP_TEMPLATE_ID || '',

  // Bhashini Voice
  bhashiniApiKey: process.env.BHASHINI_API_KEY || '',
  bhashiniUserId: process.env.BHASHINI_USER_ID || '',

  // Payments
  razorpayKeyId: process.env.RAZORPAY_KEY_ID || '',
  razorpayKeySecret: process.env.RAZORPAY_KEY_SECRET || '',
  razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',

  // Email
  emailWebhookUrl: process.env.EMAIL_WEBHOOK_URL || '',
  emailFrom: process.env.EMAIL_FROM || 'noreply@agriconnect.ai',
};
