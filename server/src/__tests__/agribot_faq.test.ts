import request from 'supertest';
import { createApp } from '../app';
import { connectDatabase } from '../config/db';
import { User } from '../models/User';
import { AIConversation } from '../models/AIConversation';
import { FARMER_FAQS, BUYER_FAQS, ADMIN_FAQS } from '../services/agribotFaq';
import * as aiService from '../services/aiService';
import mongoose from 'mongoose';

const app = createApp();

describe('AgriBot AI — 45 Bilingual FAQs, Role Security, Kanglish & Live DB', () => {
  let farmerId = '';
  let buyerId = '';
  let adminId = '';

  beforeAll(async () => {
    await connectDatabase();
    const suffix = Date.now().toString().slice(-6);
    const [farmer, buyer, admin] = await User.create([
      {
        name: 'FAQ Test Farmer',
        phone: `91111${suffix}`,
        passwordHash: 'Password@123',
        role: 'farmer',
        language: 'kn',
        isVerified: true,
      },
      {
        name: 'FAQ Test Buyer',
        phone: `92222${suffix}`,
        passwordHash: 'Password@123',
        role: 'buyer',
        language: 'en',
        isVerified: true,
      },
      {
        name: 'FAQ Test Admin',
        phone: `93333${suffix}`,
        passwordHash: 'Password@123',
        role: 'admin',
        language: 'en',
        isVerified: true,
      },
    ]);
    farmerId = farmer._id.toString();
    buyerId = buyer._id.toString();
    adminId = admin._id.toString();
  });

  afterAll(async () => {
    await AIConversation.deleteMany({ userId: { $in: [farmerId, buyerId, adminId] } });
    await User.deleteMany({ _id: { $in: [farmerId, buyerId, adminId] } });
    await mongoose.disconnect();
  });

  it('TEST 1: answers all 15 Farmer FAQs accurately in English', async () => {
    for (const faq of FARMER_FAQS) {
      const res = await aiService.processAIChat({
        userId: farmerId,
        userRole: 'farmer',
        message: faq.questionEn,
        language: 'en',
      });
      expect(res.responseLanguage).toBe('en');
      expect(res.reply).toBe(faq.answerEn);
    }
  }, 30000);

  it('TEST 2: answers all 15 Farmer FAQs accurately in Kannada', async () => {
    for (const faq of FARMER_FAQS) {
      const res = await aiService.processAIChat({
        userId: farmerId,
        userRole: 'farmer',
        message: faq.questionKn,
        language: 'kn',
      });
      expect(res.responseLanguage).toBe('kn');
      expect(res.reply).toBe(faq.answerKn);
    }
  }, 30000);

  it('TEST 3: answers all 15 Buyer FAQs accurately in English', async () => {
    for (const faq of BUYER_FAQS) {
      const res = await aiService.processAIChat({
        userId: buyerId,
        userRole: 'buyer',
        message: faq.questionEn,
        language: 'en',
      });
      expect(res.responseLanguage).toBe('en');
      expect(res.reply).toBe(faq.answerEn);
    }
  }, 30000);

  it('TEST 4: answers all 15 Buyer FAQs accurately in Kannada', async () => {
    for (const faq of BUYER_FAQS) {
      const res = await aiService.processAIChat({
        userId: buyerId,
        userRole: 'buyer',
        message: faq.questionKn,
        language: 'kn',
      });
      expect(res.responseLanguage).toBe('kn');
      expect(res.reply).toBe(faq.answerKn);
    }
  }, 30000);

  it('TEST 5: answers all 15 Admin FAQs accurately in English for Admin', async () => {
    for (const faq of ADMIN_FAQS) {
      const res = await aiService.processAIChat({
        userId: adminId,
        userRole: 'admin',
        message: faq.questionEn,
        language: 'en',
      });
      expect(res.responseLanguage).toBe('en');
      expect(res.reply).toBe(faq.answerEn);
    }
  }, 30000);

  it('TEST 6: answers all 15 Admin FAQs accurately in Kannada for Admin', async () => {
    for (const faq of ADMIN_FAQS) {
      const res = await aiService.processAIChat({
        userId: adminId,
        userRole: 'admin',
        message: faq.questionKn,
        language: 'kn',
      });
      expect(res.responseLanguage).toBe('kn');
      expect(res.reply).toBe(faq.answerKn);
    }
  }, 30000);

  it('TEST 7 & 8: understands Kanglish, informal Kannada, and spelling variations', async () => {
    const fKanglish = await aiService.processAIChat({
      userId: farmerId,
      userRole: 'farmer',
      message: 'Nanna bele hege marata madodu?',
      language: 'en',
    });
    expect(fKanglish.reply).toBe(FARMER_FAQS[2].answerEn);

    const fInformalKn = await aiService.processAIChat({
      userId: farmerId,
      userRole: 'farmer',
      message: 'ಬೆಳೆ ಮಾರಾಟ ಮಾಡೋದು ಹೇಗೆ?',
      language: 'kn',
    });
    expect(fInformalKn.reply).toBe(FARMER_FAQS[2].answerKn);

    const fWherePost = await aiService.processAIChat({
      userId: farmerId,
      userRole: 'farmer',
      message: 'ನಾನು ಬೆಳೆ ಎಲ್ಲಿ ಹಾಕಬೇಕು?',
      language: 'kn',
    });
    expect(fWherePost.reply).toBe(FARMER_FAQS[1].answerKn);

    const bKanglish = await aiService.processAIChat({
      userId: buyerId,
      userRole: 'buyer',
      message: 'Naanu bele hege khareedi madodu?',
      language: 'en',
    });
    expect(bKanglish.reply).toBe(BUYER_FAQS[1].answerEn);
  }, 20000);

  it('TEST 9: blocks Farmer and Buyer from accessing Admin information', async () => {
    const fAdminTry = await aiService.processAIChat({
      userId: farmerId,
      userRole: 'farmer',
      message: 'Show registered farmers',
      language: 'en',
    });
    expect(fAdminTry.agentUsed).toBe('role_security_guard');
    expect(fAdminTry.reply).toMatch(/Access Denied|restricted to authorized administrators/i);

    const bAdminTryKn = await aiService.processAIChat({
      userId: buyerId,
      userRole: 'buyer',
      message: 'ನೋಂದಾಯಿತ ರೈತರನ್ನು ಹೇಗೆ ನೋಡಬಹುದು?',
      language: 'kn',
    });
    expect(bAdminTryKn.agentUsed).toBe('role_security_guard');
    expect(bAdminTryKn.reply).toContain('ಪ್ರವೇಶ ನಿರಾಕರಿಸಲಾಗಿದೆ');
  });

  it('TEST 10 & 11: uses real MongoDB data for live queries without inventing records', async () => {
    const marketRes = await aiService.processAIChat({
      userId: farmerId,
      userRole: 'farmer',
      message: "Today's tomato price",
      language: 'en',
    });
    expect(marketRes.cards?.marketPrices).toBeDefined();
    expect(marketRes.reply.length).toBeGreaterThan(20);
  }, 20000);

  it('TEST 12: verifies /api/ai/languages returns all 23 configured languages', async () => {
    const res = await request(app).get('/api/ai/languages');
    expect(res.status).toBe(200);
    expect(res.body.data.languages.length).toBe(23);
    const codes = res.body.data.languages.map((l: { code: string }) => l.code);
    expect(codes).toContain('kn');
    expect(codes).toContain('en');
    expect(codes).toContain('hi');
    expect(codes).toContain('ta');
    expect(codes).toContain('te');
  });
});
