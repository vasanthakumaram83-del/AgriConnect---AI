/**
 * Seed Market Intelligence Data
 * Generates realistic historical price series for 10 crops across 6 markets (90 days)
 * Data is clearly marked as isSampleData: true and sourced from "Agmarknet Sample Dataset"
 *
 * Run: npx ts-node src/scripts/seedMarket.ts
 */

import mongoose from 'mongoose';
import { MarketPrice } from '../models/MarketPrice';
import { env } from '../config/env';

const MARKETS = [
  { market: 'Shivamogga APMC', state: 'Karnataka', district: 'Shivamogga' },
  { market: 'Bengaluru (Yeshwanthpur)', state: 'Karnataka', district: 'Bengaluru Urban' },
  { market: 'Mysuru APMC', state: 'Karnataka', district: 'Mysuru' },
  { market: 'Hassan APMC', state: 'Karnataka', district: 'Hassan' },
  { market: 'Pune Market Yard', state: 'Maharashtra', district: 'Pune' },
  { market: 'Lasalgaon APMC', state: 'Maharashtra', district: 'Nashik' },
  { market: 'Azadpur Mandi', state: 'Delhi', district: 'North West Delhi' },
  { market: 'Vashi (APMC)', state: 'Maharashtra', district: 'Navi Mumbai' },
  { market: 'Kolar APMC', state: 'Karnataka', district: 'Kolar' },
  { market: 'Tumkur APMC', state: 'Karnataka', district: 'Tumkur' },
];

const CROPS: Array<{
  name: string;
  category: string;
  basePrice: number;
  unit: string;
  volatility: number;
  trend: number;
  seasonal: boolean;
}> = [
  { name: 'Tomato', category: 'Vegetable', basePrice: 25, unit: 'kg', volatility: 0.18, trend: 0.05, seasonal: true },
  { name: 'Onion', category: 'Vegetable', basePrice: 22, unit: 'kg', volatility: 0.15, trend: -0.03, seasonal: true },
  { name: 'Potato', category: 'Vegetable', basePrice: 18, unit: 'kg', volatility: 0.10, trend: 0.02, seasonal: false },
  { name: 'Rice', category: 'Grain', basePrice: 42, unit: 'kg', volatility: 0.06, trend: 0.04, seasonal: false },
  { name: 'Wheat', category: 'Grain', basePrice: 24, unit: 'kg', volatility: 0.05, trend: 0.03, seasonal: true },
  { name: 'Maize', category: 'Grain', basePrice: 20, unit: 'kg', volatility: 0.08, trend: 0.02, seasonal: true },
  { name: 'Cotton', category: 'Fibre', basePrice: 65, unit: 'kg', volatility: 0.07, trend: 0.01, seasonal: true },
  { name: 'Sugarcane', category: 'Cash Crop', basePrice: 3.5, unit: 'kg', volatility: 0.04, trend: 0.01, seasonal: false },
  { name: 'Coconut', category: 'Plantation', basePrice: 16, unit: 'piece', volatility: 0.09, trend: 0.02, seasonal: false },
  { name: 'Arecanut', category: 'Plantation', basePrice: 450, unit: 'kg', volatility: 0.12, trend: 0.06, seasonal: false },
  { name: 'Pepper', category: 'Spice', basePrice: 380, unit: 'kg', volatility: 0.10, trend: 0.03, seasonal: false },
  { name: 'Brinjal', category: 'Vegetable', basePrice: 15, unit: 'kg', volatility: 0.20, trend: 0.01, seasonal: false },
  { name: 'Cabbage', category: 'Vegetable', basePrice: 12, unit: 'kg', volatility: 0.18, trend: -0.01, seasonal: true },
  { name: 'Cauliflower', category: 'Vegetable', basePrice: 20, unit: 'kg', volatility: 0.22, trend: 0.02, seasonal: true },
  { name: 'Banana', category: 'Fruit', basePrice: 28, unit: 'kg', volatility: 0.08, trend: 0.03, seasonal: false },
];

function randn(): number {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

async function main() {
  await mongoose.connect(env.mongodbUri);
  console.log('Connected to MongoDB');

  // Remove old sample data
  const deleted = await MarketPrice.deleteMany({ isSampleData: true });
  console.log(`Cleared ${deleted.deletedCount} old sample records`);

  const records = [];
  const DAYS = 90;

  for (const crop of CROPS) {
    // Market-specific base price variation
    for (const mkt of MARKETS) {
      // Each market has a slight price offset (+/-15%)
      const marketOffset = 1 + (Math.random() * 0.3 - 0.15);
      let price = crop.basePrice * marketOffset;
      let demandIndex = 50 + Math.random() * 30; // 50-80

      for (let d = DAYS; d >= 0; d--) {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - d);

        // Apply trend, volatility, and seasonal effect
        const noise = randn() * crop.volatility * price;
        const trendEffect = crop.trend * (DAYS - d) * 0.1;
        const seasonalEffect = crop.seasonal
          ? Math.sin((date.getMonth() / 12) * 2 * Math.PI) * price * 0.1
          : 0;

        price = clamp(price + noise + trendEffect * 0.01 + seasonalEffect * 0.01, crop.basePrice * 0.4, crop.basePrice * 2.5);
        const roundedPrice = Math.round(price * 100) / 100;

        // Demand fluctuates
        demandIndex = clamp(demandIndex + randn() * 5, 20, 95);

        const spread = roundedPrice * 0.08; // ±8% min/max spread
        const minPrice = Math.max(1, Math.round((roundedPrice - spread) * 100) / 100);
        const maxPrice = Math.round((roundedPrice + spread) * 100) / 100;
        const arrivals = Math.round(50 + Math.random() * 450);

        records.push({
          crop: crop.name,
          cropCategory: crop.category,
          market: mkt.market,
          state: mkt.state,
          district: mkt.district,
          minPrice,
          maxPrice,
          modalPrice: roundedPrice,
          unit: crop.unit,
          arrivals,
          demandIndex: Math.round(demandIndex),
          date,
          source: 'Agmarknet Sample Dataset',
          isSampleData: true,
        });
      }
    }
  }

  // Bulk insert in batches of 500
  console.log(`Inserting ${records.length} records...`);
  for (let i = 0; i < records.length; i += 500) {
    await MarketPrice.insertMany(records.slice(i, i + 500), { ordered: false });
    process.stdout.write(`\r  ${Math.min(i + 500, records.length)}/${records.length}`);
  }

  console.log(`\n✅ Seeded ${records.length} market price records`);
  console.log(`   Crops: ${CROPS.length}, Markets: ${MARKETS.length}, Days: ${DAYS}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
