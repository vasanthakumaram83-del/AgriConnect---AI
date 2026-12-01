import type { PipelineStage } from 'mongoose';
import { MarketPrice, IMarketPrice } from '../models/MarketPrice';
import { Market, IMarket } from '../models/Market';
import { Product } from '../models/Product';
import { Bid } from '../models/Bid';
import { AuditLog } from '../models/AuditLog';

// ─────────────────────────────────────────────
// 1. MARKET PRICE COMPARISON
// ─────────────────────────────────────────────
export async function getMarketPrices(filters: {
  crop?: string;
  state?: string;
  district?: string;
  market?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: 'price_high' | 'price_low' | 'market' | 'date';
}): Promise<{
  prices: Array<Record<string, unknown>>;
  summary: { avgPrice: number; maxPrice: number; minPrice: number; marketCount: number };
  dataNotice: string;
  lastUpdated: Date | null;
}> {
  const query: Record<string, unknown> = {};
  if (filters.crop) query.crop = new RegExp(`^${filters.crop.trim()}$`, 'i');
  if (filters.state) query.state = new RegExp(filters.state.trim(), 'i');
  if (filters.district) query.district = new RegExp(filters.district.trim(), 'i');
  if (filters.market) query.market = new RegExp(filters.market.trim(), 'i');

  if (filters.dateFrom || filters.dateTo) {
    const dateFilter: Record<string, Date> = {};
    if (filters.dateFrom) dateFilter.$gte = new Date(filters.dateFrom);
    if (filters.dateTo) dateFilter.$lte = new Date(filters.dateTo);
    query.date = dateFilter;
  }

  let sortField: Record<string, 1 | -1> = { date: -1 };
  if (filters.sortBy === 'price_high') sortField = { modalPrice: -1 };
  else if (filters.sortBy === 'price_low') sortField = { modalPrice: 1 };
  else if (filters.sortBy === 'market') sortField = { market: 1 };

  const prices = await MarketPrice.find(query).sort(sortField).limit(150).lean();

  // Build per-market summary: latest price only per market
  const latestByMarket = new Map<string, typeof prices[0]>();
  for (const p of prices) {
    const key = `${p.market}|${p.state}`;
    if (!latestByMarket.has(key)) latestByMarket.set(key, p);
  }
  const latest = Array.from(latestByMarket.values());

  // Compute stats
  const modalPrices = latest.map((p) => p.modalPrice);
  const avgPrice = modalPrices.length
    ? Math.round((modalPrices.reduce((a, b) => a + b, 0) / modalPrices.length) * 100) / 100
    : 0;
  const maxPrice = modalPrices.length ? Math.max(...modalPrices) : 0;
  const minPrice = modalPrices.length ? Math.min(...modalPrices) : 0;

  // Add previous record per market for diff
  const result = await Promise.all(
    latest.map(async (p) => {
      const prev = await MarketPrice.findOne({
        market: p.market,
        state: p.state,
        crop: p.crop,
        date: { $lt: new Date(p.date) },
      })
        .sort({ date: -1 })
        .lean();

      const prevPrice = prev?.modalPrice ?? null;
      const priceDiff = prevPrice !== null ? Math.round((p.modalPrice - prevPrice) * 100) / 100 : null;
      const pctChange =
        prevPrice !== null && prevPrice !== 0
          ? Math.round(((p.modalPrice - prevPrice) / prevPrice) * 10000) / 100
          : null;

      return {
        ...p,
        prevModalPrice: prevPrice,
        priceDiff,
        pctChange,
        isHighest: p.modalPrice === maxPrice,
        isLowest: p.modalPrice === minPrice,
      };
    })
  );

  // Sort result
  if (filters.sortBy === 'price_high') result.sort((a, b) => b.modalPrice - a.modalPrice);
  else if (filters.sortBy === 'price_low') result.sort((a, b) => a.modalPrice - b.modalPrice);
  else if (filters.sortBy === 'market') result.sort((a, b) => a.market.localeCompare(b.market));

  return {
    prices: result,
    summary: { avgPrice, maxPrice, minPrice, marketCount: result.length },
    dataNotice:
      'Market prices use Agmarknet/data.gov.in sample datasets. Real-time API can be connected by updating the data provider module.',
    lastUpdated: prices[0]?.date ?? null,
  };
}

// ─────────────────────────────────────────────
// 2. HISTORICAL TRENDS
// ─────────────────────────────────────────────
export async function getPriceTrends(crop: string, days = 30, market?: string) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const matchQuery: Record<string, unknown> = {
    crop: new RegExp(`^${crop}$`, 'i'),
    date: { $gte: since },
  };
  if (market) matchQuery.market = new RegExp(`^${market}$`, 'i');

  const records = await MarketPrice.find(matchQuery).sort({ date: 1 }).lean();

  // Group by date
  const byDate = new Map<string, { date: string; avgModal: number; min: number; max: number; count: number }>();
  for (const r of records) {
    const dateStr = r.date.toISOString().split('T')[0];
    const existing = byDate.get(dateStr);
    if (!existing) {
      byDate.set(dateStr, { date: dateStr, avgModal: r.modalPrice, min: r.minPrice, max: r.maxPrice, count: 1 });
    } else {
      existing.avgModal =
        Math.round(((existing.avgModal * existing.count + r.modalPrice) / (existing.count + 1)) * 100) / 100;
      existing.min = Math.min(existing.min, r.minPrice);
      existing.max = Math.max(existing.max, r.maxPrice);
      existing.count += 1;
    }
  }

  const series = Array.from(byDate.values());

  // 7-day moving average
  const seriesWithMA = series.map((point, idx) => {
    const window = series.slice(Math.max(0, idx - 6), idx + 1);
    const ma7 = Math.round((window.reduce((s, p) => s + p.avgModal, 0) / window.length) * 100) / 100;
    return { ...point, ma7 };
  });

  return {
    crop,
    periodDays: days,
    series: seriesWithMA,
    recordCount: records.length,
    isSampleData: records.length > 0 ? records[0].isSampleData : true,
  };
}

// Multi-market comparison series
export async function getMultiMarketTrends(crop: string, days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const records = await MarketPrice.find({
    crop: new RegExp(`^${crop}$`, 'i'),
    date: { $gte: since },
  })
    .sort({ date: 1 })
    .lean();

  // Group by market then date
  const byMarket = new Map<string, Map<string, number>>();
  for (const r of records) {
    const mKey = `${r.market} (${r.state})`;
    if (!byMarket.has(mKey)) byMarket.set(mKey, new Map());
    byMarket.get(mKey)!.set(r.date.toISOString().split('T')[0], r.modalPrice);
  }

  const allDates = [...new Set(records.map((r) => r.date.toISOString().split('T')[0]))].sort();
  const markets = Array.from(byMarket.keys());

  const series = allDates.map((date) => {
    const point: Record<string, string | number> = { date };
    for (const market of markets) {
      const val = byMarket.get(market)?.get(date);
      if (val !== undefined) point[market] = val;
    }
    return point;
  });

  return { crop, days, markets, series };
}

// ─────────────────────────────────────────────
// 3. DEMAND ANALYSIS (platform data + DB)
// ─────────────────────────────────────────────
export async function getDemandAnalysis(state?: string) {
  const match: Record<string, unknown> = {};
  if (state) match.state = new RegExp(state, 'i');

  const aggregated = await MarketPrice.aggregate([
    { $match: match },
    {
      $group: {
        _id: { crop: '$crop', cropCategory: '$cropCategory' },
        avgPrice: { $avg: '$modalPrice' },
        avgDemand: { $avg: '$demandIndex' },
        maxPrice: { $max: '$maxPrice' },
        minPrice: { $min: '$minPrice' },
        marketsCount: { $addToSet: '$market' },
        latestDate: { $max: '$date' },
        totalArrivals: { $sum: '$arrivals' },
      },
    },
    { $sort: { avgDemand: -1 } },
    { $limit: 25 },
  ]);

  // Enhance with platform bid/listing data
  const enhanced = await Promise.all(
    aggregated.map(async (item) => {
      const crop = item._id.crop;

      // Active bids for this crop on the platform
      const activeBidsCount = await Bid.countDocuments({
        status: { $in: ['pending', 'active'] },
      });

      // Active listings for this crop
      const activeListings = await Product.countDocuments({
        cropName: new RegExp(`^${crop}$`, 'i'),
        status: { $in: ['active', 'bidding'] },
      });

      const demandIndex = Math.round(item.avgDemand);
      const demandLevel =
        demandIndex >= 75 ? 'HIGH' : demandIndex >= 45 ? 'MEDIUM' : 'LOW';
      const demandColor = demandLevel === 'HIGH' ? 'green' : demandLevel === 'MEDIUM' ? 'yellow' : 'red';

      // Simple trend: compare recent 7 day avg vs prior 7 day avg
      const recentMatch: Record<string, unknown> = { crop: new RegExp(`^${crop}$`, 'i') };
      if (state) recentMatch.state = new RegExp(state, 'i');
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

      const recentDemand = await MarketPrice.aggregate([
        { $match: { ...recentMatch, date: { $gte: sevenDaysAgo } } },
        { $group: { _id: null, avg: { $avg: '$demandIndex' } } },
      ]);
      const priorDemand = await MarketPrice.aggregate([
        { $match: { ...recentMatch, date: { $gte: fourteenDaysAgo, $lt: sevenDaysAgo } } },
        { $group: { _id: null, avg: { $avg: '$demandIndex' } } },
      ]);

      const recentAvg = recentDemand[0]?.avg ?? demandIndex;
      const priorAvg = priorDemand[0]?.avg ?? demandIndex;
      const trendDirection =
        recentAvg > priorAvg + 3 ? 'increasing' : recentAvg < priorAvg - 3 ? 'decreasing' : 'stable';

      return {
        crop,
        cropCategory: item._id.cropCategory,
        avgPrice: Math.round(item.avgPrice * 100) / 100,
        maxPrice: item.maxPrice,
        minPrice: item.minPrice,
        demandIndex,
        demandLevel,
        demandColor,
        trendDirection,
        marketsCount: item.marketsCount.length,
        totalArrivals: Math.round(item.totalArrivals || 0),
        activeListings,
        latestDate: item.latestDate,
        platformBids: activeBidsCount,
        explanation:
          demandLevel === 'HIGH'
            ? `${crop} is in high demand with strong market activity across ${item.marketsCount.length} markets.`
            : demandLevel === 'MEDIUM'
              ? `${crop} has moderate demand. Market activity is at an average level.`
              : `${crop} currently shows lower market activity. Consider alternative crops or timing.`,
      };
    })
  );

  return enhanced;
}

// ─────────────────────────────────────────────
// 4. AI MARKET RECOMMENDATION
// ─────────────────────────────────────────────
export async function getMarketRecommendations(input: {
  crop: string;
  state?: string;
  quantity?: number;
  qualityGrade?: string;
}) {
  const { crop, state, quantity = 100 } = input;

  // Get latest price per market for this crop
  const pipeline: PipelineStage[] = [
    { $match: { crop: new RegExp(`^${crop}$`, 'i') } },
    { $sort: { date: -1 } },
    {
      $group: {
        _id: { market: '$market', state: '$state', district: '$district' },
        modalPrice: { $first: '$modalPrice' },
        maxPrice: { $first: '$maxPrice' },
        minPrice: { $first: '$minPrice' },
        demandIndex: { $first: '$demandIndex' },
        unit: { $first: '$unit' },
        date: { $first: '$date' },
        source: { $first: '$source' },
        isSampleData: { $first: '$isSampleData' },
      },
    },
    { $sort: { modalPrice: -1 } },
    { $limit: 10 },
  ];

  const markets = await MarketPrice.aggregate(pipeline);

  if (markets.length === 0) {
    return { crop, hasData: false, recommendations: [], message: 'No market data found for this crop.' };
  }

  // Get 30-day trends per market to compute slope
  const enriched = await Promise.all(
    markets.map(async (m, rank) => {
      const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const history = await MarketPrice.find({
        crop: new RegExp(`^${crop}$`, 'i'),
        market: m._id.market,
        date: { $gte: since },
      })
        .sort({ date: 1 })
        .lean();

      let priceSlope = 0;
      if (history.length >= 2) {
        const n = history.length;
        let sx = 0, sy = 0, sxy = 0, sxx = 0;
        history.forEach((r, i) => { sx += i; sy += r.modalPrice; sxy += i * r.modalPrice; sxx += i * i; });
        priceSlope = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1);
      }

      const trend = priceSlope > 0.5 ? 'rising' : priceSlope < -0.5 ? 'falling' : 'stable';
      const trendEmoji = trend === 'rising' ? '📈' : trend === 'falling' ? '📉' : '➡️';

      const demandLevel =
        m.demandIndex >= 75 ? 'HIGH' : m.demandIndex >= 45 ? 'MEDIUM' : 'LOW';

      // Scoring: price weight 50%, demand 30%, trend bonus 20%
      const priceScore = (m.modalPrice / (markets[0].modalPrice || 1)) * 50;
      const demandScore = (m.demandIndex / 100) * 30;
      const trendBonus = trend === 'rising' ? 20 : trend === 'stable' ? 10 : 0;
      const score = Math.min(100, Math.round(priceScore + demandScore + trendBonus));

      const grossValue = Math.round(m.modalPrice * quantity);

      return {
        rank: rank + 1,
        market: m._id.market,
        state: m._id.state,
        district: m._id.district,
        modalPrice: m.modalPrice,
        minPrice: m.minPrice,
        maxPrice: m.maxPrice,
        unit: m.unit,
        demandIndex: m.demandIndex,
        demandLevel,
        trend,
        trendEmoji,
        score,
        grossValue,
        isSampleData: m.isSampleData,
        dataDate: m.date,
        isTopPick: rank === 0,
        reason: buildRecommendationReason({ market: m._id.market, modalPrice: m.modalPrice, demandLevel, trend, rank }),
      };
    })
  );

  // Sort by score descending
  enriched.sort((a, b) => b.score - a.score);
  enriched.forEach((e, i) => { e.rank = i + 1; e.isTopPick = i === 0; });

  return {
    crop,
    state,
    quantity,
    hasData: true,
    recommendations: enriched,
    disclaimer:
      'Recommendations are based on available price and demand data only. Transportation costs are not included. Consult local market agents before selling.',
  };
}

function buildRecommendationReason(params: {
  market: string;
  modalPrice: number;
  demandLevel: string;
  trend: string;
  rank: number;
}) {
  const { market, modalPrice, demandLevel, trend, rank } = params;
  if (rank === 0) {
    return `${market} offers the highest modal price (₹${modalPrice}/kg) among available markets with ${demandLevel.toLowerCase()} demand${trend === 'rising' ? ' and a rising price trend' : ''}.`;
  }
  return `${market} provides competitive prices at ₹${modalPrice}/kg. Demand is ${demandLevel.toLowerCase()}${trend === 'rising' ? ' and prices are trending upward' : ''}.`;
}

// ─────────────────────────────────────────────
// 5. OLS REGRESSION PRICE FORECAST
// ─────────────────────────────────────────────
export async function getCropForecast(crop: string, market?: string, days = 7) {
  const matchQuery: Record<string, unknown> = { crop: new RegExp(`^${crop}$`, 'i') };
  if (market) matchQuery.market = new RegExp(`^${market}$`, 'i');

  const records = await MarketPrice.find(matchQuery).sort({ date: 1 }).limit(90).lean();

  if (records.length < 5) {
    return {
      crop,
      market: market ?? 'All Markets',
      hasEnoughData: false,
      message: 'Insufficient historical data for reliable prediction. At least 5 data points are needed.',
      forecast: [],
    };
  }

  const n = records.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  records.forEach((r, idx) => {
    sumX += idx; sumY += r.modalPrice;
    sumXY += idx * r.modalPrice; sumXX += idx * idx;
  });

  const denom = n * sumXX - sumX * sumX || 1;
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  // Residuals for uncertainty
  const residuals = records.map((r, idx) => r.modalPrice - (slope * idx + intercept));
  const mse = residuals.reduce((acc, val) => acc + val * val, 0) / Math.max(1, n - 2);
  const stdErr = Math.sqrt(mse);

  // MAE
  const mae = Math.round((residuals.reduce((s, r) => s + Math.abs(r), 0) / n) * 100) / 100;

  const forecastDays = Math.min(days, 30);
  const forecast = [];
  const lastDate = records[records.length - 1].date;
  for (let d = 1; d <= forecastDays; d++) {
    const x = n - 1 + d;
    const predicted = Math.max(1, Math.round((slope * x + intercept) * 100) / 100);
    const futureDate = new Date(new Date(lastDate).getTime() + d * 24 * 60 * 60 * 1000);
    forecast.push({
      date: futureDate.toISOString().split('T')[0],
      predictedPrice: predicted,
      lowerBound: Math.max(1, Math.round((predicted - 1.5 * stdErr) * 100) / 100),
      upperBound: Math.round((predicted + 1.5 * stdErr) * 100) / 100,
    });
  }

  const trendDirection = slope > 0.15 ? 'rising' : slope < -0.15 ? 'falling' : 'stable';
  const confidence = Math.max(50, Math.min(88, Math.round(85 - (stdErr / ((sumY / n) || 1)) * 100)));
  const currentAvg = Math.round((sumY / n) * 100) / 100;
  const predictedEnd = forecast[forecast.length - 1]?.predictedPrice ?? currentAvg;
  const changeAmt = Math.round((predictedEnd - currentAvg) * 100) / 100;
  const changePct = Math.round(((predictedEnd - currentAvg) / (currentAvg || 1)) * 10000) / 100;

  return {
    crop,
    market: market ?? 'All Markets',
    hasEnoughData: true,
    model: 'OLS Linear Trend Regression',
    dataPoints: n,
    trendDirection,
    slopePerDay: Math.round(slope * 100) / 100,
    confidencePercent: confidence,
    mae,
    uncertaintyNote: `±₹${Math.round(stdErr * 1.5 * 100) / 100}/kg estimated 85% band. Weather and mandi arrivals can cause actual prices to vary.`,
    currentAvgModalPrice: currentAvg,
    predictedEndPrice: predictedEnd,
    changeAmt,
    changePct,
    forecastDays,
    forecast,
    disclaimer:
      'This forecast is an estimate based on available historical data and OLS regression. It is NOT a guaranteed price. Actual prices depend on many factors including weather, government policy, demand, and supply.',
  };
}

// ─────────────────────────────────────────────
// 6. AI INSIGHTS PANEL
// ─────────────────────────────────────────────
export async function getAIInsights(crop: string, state?: string) {
  const insights: Array<{
    id: string;
    type: 'price' | 'demand' | 'trend' | 'recommendation' | 'warning';
    icon: string;
    title: string;
    body: string;
    confidence: 'high' | 'medium' | 'low';
    dataSupported: boolean;
  }> = [];

  // Latest prices for this crop
  const latest = await MarketPrice.find({
    crop: new RegExp(`^${crop}$`, 'i'),
    ...(state ? { state: new RegExp(state, 'i') } : {}),
  })
    .sort({ date: -1 })
    .limit(20)
    .lean();

  if (latest.length === 0) {
    return [
      {
        id: 'no-data',
        type: 'warning' as const,
        icon: '⚠️',
        title: 'Insufficient Data',
        body: `No market data available for ${crop}${state ? ` in ${state}` : ''}. Data may need to be updated from Agmarknet or other sources.`,
        confidence: 'low' as const,
        dataSupported: false,
      },
    ];
  }

  const modalPrices = latest.map((p) => p.modalPrice);
  const avgPrice = modalPrices.reduce((s, p) => s + p, 0) / modalPrices.length;
  const maxEntry = latest.reduce((a, b) => (a.modalPrice > b.modalPrice ? a : b));
  const minEntry = latest.reduce((a, b) => (a.modalPrice < b.modalPrice ? a : b));

  // Insight 1: Price range
  insights.push({
    id: 'price-range',
    type: 'price',
    icon: '💰',
    title: `${crop} Price Range Across Markets`,
    body: `${crop} is currently priced between ₹${minEntry.modalPrice}/${minEntry.unit} (${minEntry.market}, ${minEntry.state}) and ₹${maxEntry.modalPrice}/${maxEntry.unit} (${maxEntry.market}, ${maxEntry.state}). The average modal price is ₹${Math.round(avgPrice)}/${minEntry.unit}.`,
    confidence: 'high',
    dataSupported: true,
  });

  // Insight 2: Best market
  if (maxEntry.market !== minEntry.market) {
    insights.push({
      id: 'best-market',
      type: 'recommendation',
      icon: '🏆',
      title: `Highest Price Market: ${maxEntry.market}`,
      body: `${maxEntry.market} in ${maxEntry.state} offers the highest available price for ${crop} at ₹${maxEntry.modalPrice}/${maxEntry.unit}. This is ${Math.round(((maxEntry.modalPrice - avgPrice) / avgPrice) * 100)}% above the current average price across the available markets. Note: Transportation costs are not factored in.`,
      confidence: 'high',
      dataSupported: true,
    });
  }

  // Insight 3: 7-day trend
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentRecords = await MarketPrice.find({
    crop: new RegExp(`^${crop}$`, 'i'),
    date: { $gte: sevenDaysAgo },
  }).lean();
  const olderRecords = await MarketPrice.find({
    crop: new RegExp(`^${crop}$`, 'i'),
    date: { $lt: sevenDaysAgo, $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) },
  }).lean();

  if (recentRecords.length > 0 && olderRecords.length > 0) {
    const recentAvg = recentRecords.reduce((s, r) => s + r.modalPrice, 0) / recentRecords.length;
    const priorAvg = olderRecords.reduce((s, r) => s + r.modalPrice, 0) / olderRecords.length;
    const changePct = Math.round(((recentAvg - priorAvg) / (priorAvg || 1)) * 100);

    insights.push({
      id: '7day-trend',
      type: 'trend',
      icon: changePct > 0 ? '📈' : changePct < 0 ? '📉' : '➡️',
      title: `7-Day Price ${changePct > 0 ? 'Increase' : changePct < 0 ? 'Decrease' : 'Stability'}: ${Math.abs(changePct)}%`,
      body: `The average price of ${crop} has ${changePct > 0 ? 'increased' : changePct < 0 ? 'decreased' : 'remained stable'} by ${Math.abs(changePct)}% compared to the previous 7-day period. Recent average: ₹${Math.round(recentAvg)} vs prior: ₹${Math.round(priorAvg)}.`,
      confidence: 'medium',
      dataSupported: true,
    });
  }

  // Insight 4: Demand
  const topDemand = latest.reduce((a, b) => (a.demandIndex > b.demandIndex ? a : b));
  const demandLevel = topDemand.demandIndex >= 75 ? 'HIGH' : topDemand.demandIndex >= 45 ? 'MEDIUM' : 'LOW';
  insights.push({
    id: 'demand',
    type: 'demand',
    icon: demandLevel === 'HIGH' ? '🟢' : demandLevel === 'MEDIUM' ? '🟡' : '🔴',
    title: `Market Demand: ${demandLevel}`,
    body: `Based on demand indicators in the dataset, ${crop} shows ${demandLevel.toLowerCase()} demand${state ? ` in ${state}` : ''}. Demand index: ${topDemand.demandIndex}/100.`,
    confidence: 'medium',
    dataSupported: true,
  });

  // Insight 5: Data freshness warning
  const latestDataDate = new Date(latest[0].date);
  const daysSinceUpdate = Math.floor((Date.now() - latestDataDate.getTime()) / (1000 * 60 * 60 * 24));
  if (daysSinceUpdate > 7) {
    insights.push({
      id: 'stale-data',
      type: 'warning',
      icon: '⏰',
      title: `Data Last Updated ${daysSinceUpdate} Days Ago`,
      body: `The most recent market data for ${crop} is ${daysSinceUpdate} days old. For current market decisions, please verify prices directly with local mandis or the Agmarknet portal.`,
      confidence: 'low',
      dataSupported: true,
    });
  }

  return insights;
}

// ─────────────────────────────────────────────
// 7. AVAILABLE CROPS & LOCATIONS
// ─────────────────────────────────────────────
export async function getAvailableCrops() {
  const crops = await MarketPrice.distinct('crop');
  return crops.sort();
}

export async function getAvailableLocations() {
  const [registeredMarkets, priceLocations] = await Promise.all([
    Market.find({ isActive: true }).sort({ state: 1, name: 1 }).lean(),
    MarketPrice.aggregate<{ _id: { market: string; state: string; district: string } }>([
      {
        $group: {
          _id: { market: '$market', state: '$state', district: '$district' },
        },
      },
    ]),
  ]);

  const map = new Map<string, { name: string; state: string; district: string }>();
  for (const p of priceLocations) {
    if (p._id?.market && p._id?.state) {
      const key = `${p._id.market.toLowerCase()}|${p._id.state.toLowerCase()}`;
      map.set(key, {
        name: p._id.market,
        state: p._id.state,
        district: p._id.district || '',
      });
    }
  }
  for (const m of registeredMarkets) {
    const key = `${m.name.toLowerCase()}|${m.state.toLowerCase()}`;
    map.set(key, { name: m.name, state: m.state, district: m.district });
  }

  const marketDetails = Array.from(map.values()).sort((a, b) =>
    a.state.localeCompare(b.state) || a.name.localeCompare(b.name)
  );
  const states = Array.from(new Set(marketDetails.map((m) => m.state))).sort();
  const markets = Array.from(new Set(marketDetails.map((m) => m.name))).sort();

  return { states, markets, marketDetails };
}

// ─────────────────────────────────────────────
// 8. ADMIN CRUD
// ─────────────────────────────────────────────
export async function adminGetAllPrices(page = 1, limit = 20, crop?: string) {
  const query: Record<string, unknown> = {};
  if (crop) query.crop = new RegExp(crop, 'i');
  const skip = (page - 1) * limit;
  const [records, total] = await Promise.all([
    MarketPrice.find(query).sort({ date: -1 }).skip(skip).limit(limit).lean(),
    MarketPrice.countDocuments(query),
  ]);
  return { records, total, page, limit, totalPages: Math.ceil(total / limit) };
}

async function ensureMarketRegistered(name?: string, state?: string, district?: string) {
  if (!name || !state) return;
  await Market.updateOne(
    { name: name.trim(), state: state.trim() },
    {
      $setOnInsert: {
        name: name.trim(),
        state: state.trim(),
        district: (district || name).trim(),
        isActive: true,
      },
    },
    { upsert: true }
  );
}

export async function adminCreatePrice(data: Partial<IMarketPrice>) {
  const record = await MarketPrice.create({
    ...data,
    source: data.source || 'Admin Manual Entry',
    isSampleData: false,
  });
  await ensureMarketRegistered(record.market, record.state, record.district);
  return record;
}

export async function adminUpdatePrice(id: string, data: Partial<IMarketPrice>) {
  const updated = await MarketPrice.findByIdAndUpdate(id, { ...data, updatedAt: new Date() }, { new: true });
  if (updated) {
    await ensureMarketRegistered(updated.market, updated.state, updated.district);
  }
  return updated;
}

export async function adminDeletePrice(id: string) {
  return MarketPrice.findByIdAndDelete(id);
}

export async function adminGetMarkets() {
  // Sync existing MarketPrice locations into Market registry if registry is empty
  const count = await Market.countDocuments();
  if (count === 0) {
    const existing = await MarketPrice.aggregate<{ _id: { market: string; state: string; district: string } }>([
      { $group: { _id: { market: '$market', state: '$state', district: '$district' } } },
    ]);
    for (const item of existing) {
      if (item._id?.market && item._id?.state) {
        await ensureMarketRegistered(item._id.market, item._id.state, item._id.district);
      }
    }
  }
  return Market.find().sort({ state: 1, name: 1 }).lean();
}

export async function adminCreateMarket(data: { name: string; state: string; district: string }): Promise<IMarket> {
  const name = data.name.trim();
  const state = data.state.trim();
  const district = data.district.trim();
  const existing = await Market.findOne({
    name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    state: new RegExp(`^${state.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  });
  if (existing) {
    existing.district = district;
    existing.isActive = true;
    await existing.save();
    return existing;
  }
  return Market.create({ name, state, district, isActive: true });
}

export async function adminDeleteMarket(id: string) {
  return Market.findByIdAndDelete(id);
}

export async function getDataStats() {
  const [total, crops, loc, latest, oldest, sampleCount] = await Promise.all([
    MarketPrice.countDocuments(),
    MarketPrice.distinct('crop'),
    getAvailableLocations(),
    MarketPrice.findOne().sort({ date: -1 }).lean(),
    MarketPrice.findOne().sort({ date: 1 }).lean(),
    MarketPrice.countDocuments({ isSampleData: true }),
  ]);

  return {
    totalRecords: total,
    totalCrops: crops.length,
    totalStates: loc.states.length,
    totalMarkets: loc.markets.length,
    sampleDataRecords: sampleCount,
    realDataRecords: total - sampleCount,
    latestDataDate: latest?.date ?? null,
    oldestDataDate: oldest?.date ?? null,
    crops,
    states: loc.states,
    markets: loc.markets,
  };
}
