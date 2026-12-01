import { env } from '../config/env';
import * as otpService from '../services/otpService';

describe('OTP Service — Fast2SMS Smart OTP, Security & Demo Mode', () => {
  const originalEnv = { ...env };
  const originalFetch = global.fetch;

  beforeEach(() => {
    env.nodeEnv = 'test';
    otpService.clearOtpStateForTest();
    env.nodeEnv = 'development';
    env.otpMode = 'fast2sms';
    env.fast2smsApiKey = 'test-fast2sms-key';
    env.fast2smsOtpId = 'SMARTOTP10';
    env.fast2smsRoute = 'otp';
    env.fast2smsSenderId = '';
    env.fast2smsMessageId = '';
    jest.restoreAllMocks();
  });

  afterAll(() => {
    Object.assign(env, originalEnv);
    global.fetch = originalFetch;
    env.nodeEnv = 'test';
    otpService.clearOtpStateForTest();
  });

  it('rejects invalid Indian mobile numbers', async () => {
    await expect(otpService.requestOtp('1234567890')).rejects.toMatchObject({
      code: 'INVALID_PHONE',
    });
    await expect(otpService.requestOtp('98765')).rejects.toMatchObject({
      code: 'INVALID_PHONE',
    });
  });

  it('fails clearly when FAST2SMS_API_KEY or FAST2SMS_OTP_ID is missing and rolls back cooldown', async () => {
    env.fast2smsApiKey = '';
    await expect(otpService.requestOtp('9876543210')).rejects.toMatchObject({
      code: 'SMS_NOT_CONFIGURED',
    });

    env.fast2smsApiKey = 'valid-key';
    env.fast2smsOtpId = '';
    await expect(otpService.requestOtp('9876543210')).rejects.toMatchObject({
      code: 'SMS_OTP_ID_MISSING',
    });

    env.fast2smsOtpId = 'SMARTOTP10';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ return: true, message: ['OTP sent successfully'] }),
    } as Response);

    const res = await otpService.requestOtp('9876543210');
    expect(res.sent).toBe(true);
    expect(res.mode).toBe('production_provider');
  });

  it('rejects promotional/quick route (q) for authentication OTPs', async () => {
    env.fast2smsRoute = 'q';
    await expect(otpService.requestOtp('9876543210')).rejects.toMatchObject({
      code: 'SMS_INVALID_ROUTE',
    });
  });

  it('uses official Fast2SMS Smart OTP /dev/otp/send and /dev/otp/verify endpoints without exposing OTP', async () => {
    const fetchMock = jest.fn().mockImplementation(async (url, init) => {
      const body = JSON.parse(String(init?.body || '{}'));
      expect((init?.headers as Record<string, string>).authorization).toBe('test-fast2sms-key');
      if (String(url).includes('/dev/otp/send')) {
        expect(url).toBe('https://www.fast2sms.com/dev/otp/send');
        expect(body.mobile).toBe('9876543210');
        expect(body.otp_id).toBe('SMARTOTP10');
        expect(body.otp_length).toBe(6);
        expect(body.otp_expiry).toBe(5);
        return {
          ok: true,
          status: 200,
          json: async () => ({ return: true, message: ['OTP sent successfully'] }),
        } as Response;
      }
      if (String(url).includes('/dev/otp/verify')) {
        expect(url).toBe('https://www.fast2sms.com/dev/otp/verify');
        expect(body.mobile).toBe('9876543210');
        expect(body.otp).toBe('654321');
        return {
          ok: true,
          status: 200,
          json: async () => ({ return: true, message: ['OTP verified successfully'] }),
        } as Response;
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    global.fetch = fetchMock;

    const reqRes = await otpService.requestOtp('+91 98765 43210');
    expect(reqRes.sent).toBe(true);
    expect(reqRes.mode).toBe('production_provider');
    expect(reqRes.provider).toBe('fast2sms');
    expect(reqRes.expiresInSeconds).toBe(300);
    expect(reqRes.cooldownSeconds).toBe(30);
    expect(reqRes.demoOtp).toBeUndefined();
    expect(reqRes.devHint).toBeUndefined();

    // Verify via /dev/otp/verify succeeds
    await expect(otpService.verifyOtp('9876543210', '654321', true)).resolves.toBe(true);

    // Reusing the same OTP fails
    await expect(otpService.verifyOtp('9876543210', '654321', false)).rejects.toThrow(/No active OTP/i);

    // Registration verification succeeds once and is consumed
    await expect(otpService.consumeRegistrationVerification('9876543210')).resolves.toBe(true);
    await expect(otpService.consumeRegistrationVerification('9876543210')).rejects.toThrow(/verify your mobile/i);
  });

  it('handles Fast2SMS provider rejection (e.g. insufficient balance) cleanly', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ return: false, message: 'Insufficient balance in your wallet' }),
    } as Response);

    await expect(otpService.requestOtp('9876543211')).rejects.toThrow(/balance is insufficient/i);
  });

  it('locks out after 5 wrong OTP attempts via /dev/otp/verify', async () => {
    global.fetch = jest.fn().mockImplementation(async (url) => {
      if (String(url).includes('/dev/otp/send')) {
        return { ok: true, status: 200, json: async () => ({ return: true }) } as Response;
      }
      return { ok: false, status: 400, json: async () => ({ return: false, message: 'Invalid OTP' }) } as Response;
    });

    await otpService.requestOtp('9876543212');

    for (let i = 1; i <= 4; i++) {
      await expect(otpService.verifyOtp('9876543212', '000000')).rejects.toThrow(/Invalid OTP/);
    }
    await expect(otpService.verifyOtp('9876543212', '000000')).rejects.toThrow(/Maximum OTP verification attempts/);
  });

  it('rejects expired OTP after 5 minutes', async () => {
    const baseTime = 1700000000000;
    jest.spyOn(Date, 'now').mockReturnValue(baseTime);

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ return: true }),
    } as Response);

    await otpService.requestOtp('9876543213');

    jest.spyOn(Date, 'now').mockReturnValue(baseTime + 5 * 60 * 1000 + 1000);
    await expect(otpService.verifyOtp('9876543213', '123456')).rejects.toThrow(/expired/i);
  });

  it('enforces 30s resend cooldown and 5/hour rate limit', async () => {
    let t = 1700000000000;
    jest.spyOn(Date, 'now').mockImplementation(() => t);

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ return: true }),
    } as Response);

    await otpService.requestOtp('9876543214');

    // Immediate resend blocked by 30s cooldown
    await expect(otpService.requestOtp('9876543214')).rejects.toMatchObject({ code: 'OTP_COOLDOWN' });

    // 2nd through 5th sends succeed
    for (let i = 0; i < 4; i++) {
      t += 31_000;
      await otpService.requestOtp('9876543214');
    }

    // 6th send within same hour blocked
    t += 31_000;
    await expect(otpService.requestOtp('9876543214')).rejects.toMatchObject({ code: 'OTP_HOURLY_LIMIT' });
  });

  it('supports demo mode with clearly labeled random DEMO OTP and still requires verification', async () => {
    env.otpMode = 'demo';
    const res = await otpService.requestOtp('9876543215');
    expect(res.mode).toBe('demo');
    expect(res.provider).toBe('demo');
    expect(res.demoOtp).toMatch(/^\d{6}$/);
    expect(res.devHint).toContain('DEMO MODE');

    await expect(otpService.consumeRegistrationVerification('9876543215')).rejects.toThrow(/verify your mobile/i);

    await expect(otpService.verifyOtp('9876543215', res.demoOtp!, true)).resolves.toBe(true);
    await expect(otpService.consumeRegistrationVerification('9876543215')).resolves.toBe(true);
  });
});
