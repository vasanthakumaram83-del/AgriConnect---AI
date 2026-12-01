import { Request, Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth';
import * as aiService from '../services/aiService';
import * as voiceService from '../services/voiceService';
import { AIConversation } from '../models/AIConversation';
import { MarketPrice } from '../models/MarketPrice';
import { Product } from '../models/Product';
import { BadRequestError, ForbiddenError } from '../utils/errors';

export async function chat(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const result = await aiService.processAIChat({
      userId: req.user!._id.toString(),
      userRole: req.user!.role,
      userProfileLanguage: req.user!.language,
      message: req.body.message,
      language: req.body.language,
      context: req.body.context,
      confirmListing: Boolean(req.body.confirmListing),
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function getHistory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const convo = await AIConversation.findOne({ userId: req.user!._id }).lean();
    res.json({
      success: true,
      data: convo?.messages || [],
      sessionState: convo?.sessionState || {},
    });
  } catch (err) {
    next(err);
  }
}

export async function clearHistory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await AIConversation.findOneAndUpdate(
      { userId: req.user!._id },
      { $set: { messages: [], sessionState: {} } },
      { upsert: true }
    );
    res.json({ success: true, data: { cleared: true } });
  } catch (err) {
    next(err);
  }
}

export async function getRecommendations(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const requestedFarmerId = req.params.farmerId || req.user!._id.toString();
    if (req.user!.role !== 'admin' && requestedFarmerId !== req.user!._id.toString()) {
      throw new ForbiddenError('You are not authorized to access another farmer’s recommendations.');
    }

    const [listings, topMarkets] = await Promise.all([
      Product.find({ farmerId: requestedFarmerId, status: { $in: ['active', 'bidding'] } }),
      MarketPrice.find().sort({ demandIndex: -1, modalPrice: -1 }).limit(6),
    ]);

    res.json({
      success: true,
      data: {
        activeListingsCount: listings.length,
        topDemandMarkets: topMarkets,
        advisory:
          listings.length > 0
            ? 'Compare your current highest bid against the modal market rates below before accepting.'
            : 'Tomatoes and Onions show strong demand in Karnataka and Maharashtra sample datasets.',
        isSampleData: true,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getLanguages(_req: Request, res: Response) {
  const caps = voiceService.getVoiceCapabilities();
  res.json({
    success: true,
    data: {
      languages: caps.languages,
      bhashiniConfigured: caps.bhashiniConfigured,
      fallbackNote:
        'Browser Web Speech API provides live STT/TTS for supported regional locales when Bhashini credentials are not configured.',
    },
  });
}

export async function getVoiceCapabilitiesHandler(req: Request, res: Response) {
  const lang = typeof req.query.language === 'string' ? req.query.language : undefined;
  res.json({
    success: true,
    data: voiceService.getVoiceCapabilities(lang),
  });
}

export async function speechToTextHandler(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw new BadRequestError('Audio file is required for speech recognition.', 'AUDIO_MISSING');
    }
    const language = typeof req.body.language === 'string' ? req.body.language : req.user!.language || 'en';
    const result = await voiceService.transcribeAudio({
      audioBuffer: req.file.buffer,
      mimeType: req.file.mimetype,
      language,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}

export async function textToSpeechHandler(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const language = typeof req.body.language === 'string' ? req.body.language : req.user!.language || 'en';
    const result = await voiceService.synthesizeSpeech({
      text: req.body.text,
      language,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}
