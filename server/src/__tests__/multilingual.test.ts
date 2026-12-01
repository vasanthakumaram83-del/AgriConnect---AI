import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../app';
import { connectDatabase } from '../config/db';
import { env } from '../config/env';
import { User } from '../models/User';
import { AIConversation } from '../models/AIConversation';
import { detectLanguage, resolveResponseLanguage } from '../services/languageDetector';

describe('AgriBot Multilingual Intelligence & Language Detection', () => {
  const app = createApp();
  let farmerToken = '';
  let farmerId = '';

  beforeAll(async () => {
    await connectDatabase();
    const suffix = Date.now().toString().slice(-6);
    const farmer = await User.create({
      name: 'Multilingual Test Farmer',
      phone: `9888${suffix}`,
      passwordHash: 'TestPass123!',
      role: 'farmer',
      language: 'en',
      isVerified: true,
      isPhoneVerified: true,
    });
    farmerId = farmer._id.toString();
    farmerToken = jwt.sign({ userId: farmerId, role: 'farmer' }, env.jwtSecret, { expiresIn: '1h' });
  }, 30000);

  afterAll(async () => {
    if (farmerId) {
      await AIConversation.deleteMany({ userId: farmerId });
      await User.findByIdAndDelete(farmerId);
    }
    await mongoose.connection.close();
  });

  it('detects Kannada, Hindi, Tamil, Telugu, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Urdu, Odia, and mixed-language inputs', () => {
    expect(detectLanguage('ಟೊಮೇಟೊ ಬೆಲೆ ಇಂದು ಎಷ್ಟು?').languageCode).toBe('kn');
    expect(detectLanguage('आज टमाटर का भाव क्या है?').languageCode).toBe('hi');
    expect(detectLanguage('இன்று சந்தையில் தக்காளி விலை எவ்வளவு?').languageCode).toBe('ta');
    expect(detectLanguage('ఈరోజు మార్కెట్లో టమాటా ధర ఎంత?').languageCode).toBe('te');
    expect(detectLanguage('ഇന്ന് തക്കാളി വില എത്രയാണ്?').languageCode).toBe('ml');
    expect(detectLanguage('आज कांदा बाजारभाव किती आहे?').languageCode).toBe('mr');
    expect(detectLanguage('আজ টমেটোর দাম কত?').languageCode).toBe('bn');
    expect(detectLanguage('આજે ટામેટાનો ભાવ શું છે?').languageCode).toBe('gu');
    expect(detectLanguage('ਅੱਜ ਟਮਾਟਰ ਦਾ ਭਾਅ ਕੀ ਹੈ?').languageCode).toBe('pa');
    expect(detectLanguage('آج ٹماٹر کی قیمت کیا ہے؟').languageCode).toBe('ur');
    expect(detectLanguage('ଆଜି ଟମାଟୋ ଦର କେତେ?').languageCode).toBe('or');

    const mixed = detectLanguage('Tomato crop ಗೆ ಯಾವ fertilizer ಹಾಕಬೇಕು?');
    expect(mixed.languageCode).toBe('kn');
    expect(mixed.isMixed).toBe(true);
  });

  it('enforces 5-level language priority logic', () => {
    const detectedHi = detectLanguage('आज टमाटर का भाव क्या है?');
    // Priority 1: explicit selector overrides detected language
    const p1 = resolveResponseLanguage({
      selectedLanguage: 'kn',
      detected: detectedHi,
      conversationLanguage: 'en',
      profileLanguage: 'en',
    });
    expect(p1.responseLanguageCode).toBe('kn');
    expect(p1.prioritySource).toBe('explicit_selector');

    // Priority 2: auto mode uses detected message language
    const p2 = resolveResponseLanguage({
      selectedLanguage: 'auto',
      detected: detectedHi,
      conversationLanguage: 'en',
      profileLanguage: 'en',
    });
    expect(p2.responseLanguageCode).toBe('hi');
    expect(p2.prioritySource).toBe('detected_message');
  });

  it('Test 1 — Kannada: responds in Kannada script for fertilizer question', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'ನನ್ನ ಬೆಳೆಗೆ ಯಾವ ಗೊಬ್ಬರ ಹಾಕಬೇಕು?', language: 'auto' });

    expect(res.status).toBe(200);
    expect(res.body.data.detectedLanguageCode).toBe('kn');
    expect(res.body.data.responseLanguage).toBe('kn');
    expect(res.body.data.agentUsed).toBe('fertilizer_advice');
    expect(res.body.data.reply).toMatch(/[\u0C80-\u0CFF]/);
  });

  it('Test 2 — Hindi: responds in Devanagari Hindi script', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'मेरी फसल में कौन सा खाद डालना चाहिए?', language: 'auto' });

    expect(res.status).toBe(200);
    expect(res.body.data.detectedLanguageCode).toBe('hi');
    expect(res.body.data.responseLanguage).toBe('hi');
    expect(res.body.data.agentUsed).toBe('fertilizer_advice');
    expect(res.body.data.reply).toMatch(/[\u0900-\u097F]/);
  });

  it('Test 3 — Tamil: responds in Tamil script', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'என் பயிருக்கு எந்த உரம் பயன்படுத்த வேண்டும்?', language: 'auto' });

    expect(res.status).toBe(200);
    expect(res.body.data.detectedLanguageCode).toBe('ta');
    expect(res.body.data.responseLanguage).toBe('ta');
    expect(res.body.data.reply).toMatch(/[\u0B80-\u0BFF]/);
  });

  it('Test 4 — Telugu: responds in Telugu script', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'నా పంటకు ఏ ఎరువులు వేయాలి?', language: 'auto' });

    expect(res.status).toBe(200);
    expect(res.body.data.detectedLanguageCode).toBe('te');
    expect(res.body.data.responseLanguage).toBe('te');
    expect(res.body.data.reply).toMatch(/[\u0C00-\u0C7F]/);
  });

  it('Test 5 — English: responds in English for English input', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'What fertilizer should I use for my crop?', language: 'auto' });

    expect(res.status).toBe(200);
    expect(res.body.data.responseLanguage).toBe('en');
    expect(res.body.data.agentUsed).toBe('fertilizer_advice');
    expect(res.body.data.reply).toMatch(/NPK|Soil/i);
  });

  it('Test 6 — Mixed Language: detects mixed Kannada+English and answers in Kannada', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'Tomato crop ಗೆ ಯಾವ fertilizer ಹಾಕಬೇಕು?', language: 'auto' });

    expect(res.status).toBe(200);
    expect(res.body.data.isMixed).toBe(true);
    expect(res.body.data.responseLanguage).toBe('kn');
    expect(res.body.data.reply).toMatch(/[\u0C80-\u0CFF]/);
  });

  it('Test 7 — Follow-up context: preserves Tomato crop across turns in Kannada', async () => {
    await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'ನನ್ನ ಹೊಲದಲ್ಲಿ ಟೊಮೇಟೊ ಇದೆ.', language: 'auto' });

    const followUp = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'ಯಾವ fertilizer ಉತ್ತಮ?', language: 'auto' });

    expect(followUp.status).toBe(200);
    expect(followUp.body.data.responseLanguage).toBe('kn');
    expect(followUp.body.data.agentUsed).toBe('fertilizer_advice');
    expect(followUp.body.data.reply).toContain('Tomato');
  });

  it('Priority 1 selector override: forces Hindi response even on English input when hi is selected', async () => {
    const res = await request(app)
      .post('/api/ai/chat')
      .set('Authorization', `Bearer ${farmerToken}`)
      .send({ message: 'What is today tomato price?', language: 'hi' });

    expect(res.status).toBe(200);
    expect(res.body.data.responseLanguage).toBe('hi');
    expect(res.body.data.prioritySource).toBe('explicit_selector');
    expect(res.body.data.reply).toMatch(/[\u0900-\u097F]/);
  });
});
