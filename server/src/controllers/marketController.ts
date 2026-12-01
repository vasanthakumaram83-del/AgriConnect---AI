import { Request, Response, NextFunction } from 'express';
import * as marketService from '../services/marketService';
import { AuditLog } from '../models/AuditLog';
import { AuthRequest } from '../middleware/auth';
import { BadRequestError } from '../utils/errors';
import { emitMarketUpdate } from '../config/socket';

// GET /api/market/prices
export async function getPrices(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await marketService.getMarketPrices({
      crop: req.query.crop as string | undefined,
      state: req.query.state as string | undefined,
      district: req.query.district as string | undefined,
      market: req.query.market as string | undefined,
      dateFrom: req.query.dateFrom as string | undefined,
      dateTo: req.query.dateTo as string | undefined,
      sortBy: req.query.sortBy as 'price_high' | 'price_low' | 'market' | 'date' | undefined,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/trends
export async function getTrends(req: Request, res: Response, next: NextFunction) {
  try {
    const crop = (req.query.crop as string) || 'Tomato';
    const period = parseInt((req.query.period as string) || '30', 10);
    const market = req.query.market as string | undefined;
    const data = await marketService.getPriceTrends(crop, period, market);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/multi-trends
export async function getMultiTrends(req: Request, res: Response, next: NextFunction) {
  try {
    const crop = (req.query.crop as string) || 'Tomato';
    const days = parseInt((req.query.days as string) || '30', 10);
    const data = await marketService.getMultiMarketTrends(crop, days);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/demand
export async function getDemand(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await marketService.getDemandAnalysis(req.query.state as string | undefined);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/forecast/:crop
export async function getForecast(req: Request, res: Response, next: NextFunction) {
  try {
    const crop = req.params.crop || 'Tomato';
    const market = req.query.market as string | undefined;
    const days = parseInt((req.query.days as string) || '7', 10);
    const data = await marketService.getCropForecast(crop, market, days);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/recommendations
export async function getRecommendations(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await marketService.getMarketRecommendations({
      crop: (req.query.crop as string) || 'Tomato',
      state: req.query.state as string | undefined,
      quantity: parseInt((req.query.quantity as string) || '100', 10),
      qualityGrade: req.query.qualityGrade as string | undefined,
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/insights
export async function getInsights(req: Request, res: Response, next: NextFunction) {
  try {
    const crop = (req.query.crop as string) || 'Tomato';
    const state = req.query.state as string | undefined;
    const data = await marketService.getAIInsights(crop, state);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/crops
export async function getCrops(req: Request, res: Response, next: NextFunction) {
  try {
    const crops = await marketService.getAvailableCrops();
    res.json({ success: true, data: crops });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/locations
export async function getLocations(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await marketService.getAvailableLocations();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// ─────────────────────────────────────────────
// ADMIN ENDPOINTS
// ─────────────────────────────────────────────

// GET /api/market/admin/prices
export async function adminGetPrices(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt((req.query.page as string) || '1', 10);
    const limit = parseInt((req.query.limit as string) || '20', 10);
    const crop = req.query.crop as string | undefined;
    const data = await marketService.adminGetAllPrices(page, limit, crop);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/admin/stats
export async function adminGetStats(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const data = await marketService.getDataStats();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// POST /api/market/admin/prices
export async function adminCreatePrice(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { crop, market, state, district, minPrice, maxPrice, modalPrice, unit, demandIndex, date, source } = req.body;
    if (!crop || !market || !state || !district || !modalPrice || !date) {
      throw new BadRequestError('crop, market, state, district, modalPrice, and date are required');
    }
    const record = await marketService.adminCreatePrice({
      crop, market, state, district,
      minPrice: parseFloat(minPrice) || 0,
      maxPrice: parseFloat(maxPrice) || parseFloat(modalPrice),
      modalPrice: parseFloat(modalPrice),
      unit: unit || 'kg',
      demandIndex: parseInt(demandIndex) || 70,
      date: new Date(date),
      source: source || 'Admin Entry',
    });
    // Audit
    if (req.user) {
      await AuditLog.create({
        userId: req.user._id,
        action: 'MARKET_PRICE_CREATED',
        resource: 'MarketPrice',
        resourceId: record._id.toString(),
        details: { crop, market, state, modalPrice },
      }).catch(() => undefined);
    }
    emitMarketUpdate('market:updated', { crop, market, state });
    res.status(201).json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

// PUT /api/market/admin/prices/:id
export async function adminUpdatePrice(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const record = await marketService.adminUpdatePrice(req.params.id, req.body);
    if (!record) throw new BadRequestError('Record not found');
    if (req.user) {
      await AuditLog.create({
        userId: req.user._id,
        action: 'MARKET_PRICE_UPDATED',
        resource: 'MarketPrice',
        resourceId: req.params.id,
        details: req.body,
      }).catch(() => undefined);
    }
    emitMarketUpdate('market:updated', { id: req.params.id });
    res.json({ success: true, data: record });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/market/admin/prices/:id
export async function adminDeletePrice(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await marketService.adminDeletePrice(req.params.id);
    if (req.user) {
      await AuditLog.create({
        userId: req.user._id,
        action: 'MARKET_PRICE_DELETED',
        resource: 'MarketPrice',
        resourceId: req.params.id,
        details: {},
      }).catch(() => undefined);
    }
    emitMarketUpdate('market:updated', { id: req.params.id, deleted: true });
    res.json({ success: true, message: 'Record deleted' });
  } catch (err) {
    next(err);
  }
}

// GET /api/market/admin/markets
export async function adminGetMarkets(_req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const markets = await marketService.adminGetMarkets();
    res.json({ success: true, data: markets });
  } catch (err) {
    next(err);
  }
}

// POST /api/market/admin/markets
export async function adminCreateMarket(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { name, state, district } = req.body;
    if (!name || !state || !district) {
      throw new BadRequestError('Market name, state, and district are required');
    }
    const market = await marketService.adminCreateMarket({ name, state, district });
    if (req.user) {
      await AuditLog.create({
        userId: req.user._id,
        action: 'MARKET_CREATED',
        resource: 'Market',
        resourceId: market._id.toString(),
        details: { name: market.name, state: market.state, district: market.district },
      }).catch(() => undefined);
    }
    emitMarketUpdate('market:locations_updated', { name: market.name, state: market.state, district: market.district });
    res.status(201).json({ success: true, data: market });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/market/admin/markets/:id
export async function adminDeleteMarket(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await marketService.adminDeleteMarket(req.params.id);
    if (req.user) {
      await AuditLog.create({
        userId: req.user._id,
        action: 'MARKET_DELETED',
        resource: 'Market',
        resourceId: req.params.id,
        details: {},
      }).catch(() => undefined);
    }
    emitMarketUpdate('market:locations_updated', { id: req.params.id, deleted: true });
    res.json({ success: true, message: 'Market deleted' });
  } catch (err) {
    next(err);
  }
}
