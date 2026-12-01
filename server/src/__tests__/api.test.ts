import request from 'supertest';
import { createApp } from '../app';
import * as otpService from '../services/otpService';
import * as marketService from '../services/marketService';
import * as aiTools from '../services/aiTools';

describe('AgriConnect AI Backend Core Checks', () => {
  const app = createApp();

  it('GET /api/health returns healthy status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe('AgriConnect AI API');
  });

  it('GET /api/ai/languages returns all 22+ scheduled Indian languages', async () => {
    const res = await request(app).get('/api/ai/languages');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.languages.length).toBeGreaterThanOrEqual(22);
    const kn = res.body.data.languages.find((l: { code: string }) => l.code === 'kn');
    expect(kn).toBeDefined();
    expect(kn.sttSupported).toBe(true);
  });

  it('OTP service generates dev mock OTP, enforces cooldown, and verifies 123456', async () => {
    otpService.clearOtpStateForTest('9876543210');
    const reqRes = await otpService.requestOtp('+91 9876543210');
    expect(reqRes.sent).toBe(true);
    expect(reqRes.mode).toBe('development_mock');
    expect(reqRes.cooldownSeconds).toBe(30);
    expect(reqRes.maskedPhone).toBe('98XXXXXX10');

    // Immediate resend should trigger 60s cooldown
    await expect(otpService.requestOtp('9876543210')).rejects.toThrow(/Please wait/);

    expect(await otpService.verifyOtp('9876543210', '123456')).toBe(true);
    expect(await otpService.consumeRegistrationVerification('9876543210')).toBe(true);
  });

  it('OTP service rejects invalid Indian mobile numbers', async () => {
    await expect(otpService.requestOtp('1234567890')).rejects.toThrow(/valid 10-digit Indian mobile/);
  });

  it('Protected routes reject unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/wallet');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('Product creation rejects unauthenticated requests with 401', async () => {
    const res = await request(app).post('/api/products').send({ title: 'Test' });
    expect(res.status).toBe(401);
  });

  it('Market service exports forecast function', () => {
    expect(typeof marketService.getCropForecast).toBe('function');
  });

  it('GET /api/ai/voice/capabilities returns honest STT/TTS capabilities for all 22+ languages', async () => {
    const res = await request(app).get('/api/ai/voice/capabilities');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.languages.length).toBeGreaterThanOrEqual(22);

    const kn = res.body.data.languages.find((l: { code: string }) => l.code === 'kn');
    expect(kn.sttSupported).toBe(true);
    expect(kn.ttsSupported).toBe(true);

    const sat = res.body.data.languages.find((l: { code: string }) => l.code === 'sat');
    expect(sat.sttSupported).toBe(false);
    expect(sat.ttsProvider).toBe('text_only');
  });

  it('AI chat & history endpoints enforce authentication', async () => {
    const chatRes = await request(app).post('/api/ai/chat').send({ message: 'Tomato price' });
    expect(chatRes.status).toBe(401);

    const clearRes = await request(app).delete('/api/ai/history');
    expect(clearRes.status).toBe(401);
  });

  it('AI platform help tool returns valid AgriConnect AI routes', () => {
    const help = aiTools.getPlatformHelp('How do I accept a bid?');
    expect(help.route).toBe('/farmer/listings');
    expect(help.steps.length).toBeGreaterThan(0);
  });
});
