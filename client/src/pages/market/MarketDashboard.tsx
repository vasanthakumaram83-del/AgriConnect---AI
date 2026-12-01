import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { Card, Badge, Loading, PageBanner } from '../../components/ui/UI';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { TrendingUp, BarChart3, Info } from 'lucide-react';

const DEFAULT_CROPS = ['Tomato', 'Onion', 'Potato', 'Rice', 'Wheat'];

export function MarketDashboard() {
  const { t } = useLanguage();
  const [selectedCrop, setSelectedCrop] = useState('Tomato');

  const { data: demand = [] } = useQuery<
    Array<{ crop: string; state: string; avgPrice: number; demandIndex: number; marketsCount: number }>
  >({
    queryKey: ['market-demand'],
    queryFn: async () => (await api.get('/market/demand')).data.data,
  });

  const availableCrops = Array.from(
    new Set([
      ...demand.map((d) => d.crop),
      ...DEFAULT_CROPS,
    ])
  );

  const { data: trends, isLoading: loadingTrends } = useQuery<{
    series: Array<{ date: string; avgModal: number; min: number; max: number }>;
    isSampleData: boolean;
  }>({
    queryKey: ['market-trends', selectedCrop],
    queryFn: async () => (await api.get(`/market/trends?crop=${encodeURIComponent(selectedCrop)}&period=30`)).data.data,
  });

  const { data: forecast } = useQuery<{
    hasEnoughData: boolean;
    model?: string;
    trendDirection?: string;
    confidencePercent?: number;
    uncertaintyNote?: string;
    currentAvgModalPrice?: number;
    forecast: Array<{ date: string; predictedPrice: number; lowerBound: number; upperBound: number }>;
  }>({
    queryKey: ['market-forecast', selectedCrop],
    queryFn: async () => (await api.get(`/market/forecast/${encodeURIComponent(selectedCrop)}`)).data.data,
  });

  if (loadingTrends && !trends) return <Loading text={t('loading')} />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="AI MARKET INTELLIGENCE & OLS FORECASTING"
        title="Crop Price & Demand Intelligence"
        subtitle="Historical mandi trends, regional demand index, and statistical price forecasting."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {availableCrops.map((c) => (
              <button
                key={c}
                onClick={() => setSelectedCrop(c)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  selectedCrop === c
                    ? 'bg-white text-[#1B4332] shadow-sm'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        }
      />

      <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex items-center gap-2 text-xs text-amber-900">
        <Info className="w-4 h-4 shrink-0" />
        <span>
          <strong>Data Transparency:</strong> Market intelligence charts use clearly labelled Agmarknet / data.gov.in sample datasets seeded with timestamps. Forecasts are statistical estimates with uncertainty bands, not guaranteed prices.
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card accent="green" className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#1B4332]" /> 30-Day Price Trend — {selectedCrop} (₹/kg)
            </h2>
            <div className="flex items-center gap-2">
              <select
                aria-label="Switch Crop"
                value={selectedCrop}
                onChange={(e) => setSelectedCrop(e.target.value)}
                className="px-3 py-1.5 rounded-xl border border-green-300 bg-green-50 text-green-900 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-green-500 cursor-pointer"
              >
                {availableCrops.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <Badge color="amber">Sample Dataset</Badge>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {availableCrops.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCrop(c)}
                className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                  selectedCrop === c
                    ? 'bg-[#1B4332] text-white border-[#1B4332]'
                    : 'bg-white text-gray-700 border-gray-200 hover:border-green-400'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trends?.series || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="avgModal" stroke="#1B4332" strokeWidth={2.5} name="Modal Price (₹)" dot={false} />
                <Line type="monotone" dataKey="max" stroke="#40916C" strokeDasharray="4 4" name="Max (₹)" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card accent="green" className="space-y-4">
          <h2 className="text-lg font-extrabold text-gray-900">7-Day Price Forecast ({selectedCrop})</h2>
          {forecast?.hasEnoughData ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between bg-[#D8F3DC]/60 border border-green-200 p-3 rounded-xl">
                <div>
                  <p className="text-xs text-gray-600">Projected Trend</p>
                  <p className="text-lg font-extrabold text-[#1B4332] uppercase">{forecast.trendDirection}</p>
                </div>
                <Badge color="green">{forecast.confidencePercent}% Confidence</Badge>
              </div>
              <p className="text-xs text-gray-600">{forecast.uncertaintyNote}</p>
              <div className="divide-y divide-gray-100 text-xs">
                {forecast.forecast.slice(0, 5).map((f) => (
                  <div key={f.date} className="py-2 flex justify-between">
                    <span className="text-gray-600">{f.date}</span>
                    <span className="font-bold text-[#1B4332]">₹{f.predictedPrice}/kg</span>
                    <span className="text-gray-400">({f.lowerBound}–{f.upperBound})</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">Insufficient history for {selectedCrop}.</p>
          )}
        </Card>
      </div>

      <Card accent="green" className="space-y-4">
        <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-[#1B4332]" /> Regional Demand Index &amp; Average Modal Prices
        </h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={demand}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="crop" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="demandIndex" fill="#2D6A4F" name="Demand Index (0-100)" radius={[6, 6, 0, 0]} />
              <Bar dataKey="avgPrice" fill="#74C69D" name="Avg Modal Price (₹/kg)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
