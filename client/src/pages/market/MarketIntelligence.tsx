/**
 * MarketIntelligence.tsx
 * Complete AI-Based Market Intelligence Dashboard
 * Used across Farmer (/farmer/market-intelligence), Buyer (/buyer/market-intelligence),
 * and Admin (/admin/market-intelligence) routes.
 *
 * Role-based: Admin sees extra CRUD panel; Farmers/Buyers see the read-only analysis.
 */

import { useState, useMemo, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine,
  Area,
  AreaChart,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Minus,
  Search,
  RefreshCw,
  Star,
  AlertTriangle,
  Info,
  CheckCircle2,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Trash2,
  Edit2,
  X,
  Download,
  Filter,
  Layers,
  Zap,
  MapPin,
  Clock,
  Database,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { Button, Badge, Loading } from '../../components/ui/UI';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────
interface MarketPrice {
  _id: string;
  crop: string;
  cropCategory: string;
  market: string;
  state: string;
  district: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: string;
  demandIndex: number;
  date: string;
  source: string;
  isSampleData: boolean;
  prevModalPrice?: number | null;
  priceDiff?: number | null;
  pctChange?: number | null;
  isHighest?: boolean;
  isLowest?: boolean;
}

interface TrendPoint {
  date: string;
  avgModal: number;
  min: number;
  max: number;
  ma7: number;
  count: number;
}

interface DemandItem {
  crop: string;
  cropCategory: string;
  avgPrice: number;
  maxPrice: number;
  minPrice: number;
  demandIndex: number;
  demandLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  demandColor: string;
  trendDirection: 'increasing' | 'decreasing' | 'stable';
  marketsCount: number;
  activeListings: number;
  explanation: string;
}

interface ForecastPoint {
  date: string;
  predictedPrice: number;
  lowerBound: number;
  upperBound: number;
}

interface ForecastData {
  crop: string;
  market: string;
  hasEnoughData: boolean;
  message?: string;
  model?: string;
  dataPoints?: number;
  trendDirection?: 'rising' | 'falling' | 'stable';
  slopePerDay?: number;
  confidencePercent?: number;
  mae?: number;
  currentAvgModalPrice?: number;
  predictedEndPrice?: number;
  changeAmt?: number;
  changePct?: number;
  forecastDays?: number;
  forecast: ForecastPoint[];
  disclaimer?: string;
  uncertaintyNote?: string;
}

interface Recommendation {
  rank: number;
  market: string;
  state: string;
  district: string;
  modalPrice: number;
  unit: string;
  demandLevel: string;
  trend: string;
  trendEmoji: string;
  score: number;
  grossValue: number;
  isTopPick: boolean;
  reason: string;
  isSampleData: boolean;
}

interface AIInsight {
  id: string;
  type: 'price' | 'demand' | 'trend' | 'recommendation' | 'warning';
  icon: string;
  title: string;
  body: string;
  confidence: 'high' | 'medium' | 'low';
  dataSupported: boolean;
}

interface AdminPrice {
  _id: string;
  crop: string;
  market: string;
  state: string;
  district: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  unit: string;
  demandIndex: number;
  date: string;
  source: string;
  isSampleData: boolean;
}

interface RegisteredMarket {
  _id: string;
  name: string;
  state: string;
  district: string;
  isActive: boolean;
  createdAt?: string;
}

// ─────────────────────────────────────────────
// Colour palette helpers
// ─────────────────────────────────────────────
const MARKET_COLORS = [
  '#16a34a', '#2563eb', '#7c3aed', '#d97706', '#dc2626',
  '#0891b2', '#be185d', '#65a30d', '#7c2d12', '#1e40af',
];

function demandBadgeColor(level: string): 'green' | 'amber' | 'red' {
  return level === 'HIGH' ? 'green' : level === 'MEDIUM' ? 'amber' : 'red';
}

function trendIcon(dir: string) {
  if (dir === 'increasing' || dir === 'rising') return <TrendingUp className="w-3.5 h-3.5 text-green-600 inline" />;
  if (dir === 'decreasing' || dir === 'falling') return <TrendingDown className="w-3.5 h-3.5 text-red-500 inline" />;
  return <Minus className="w-3.5 h-3.5 text-gray-400 inline" />;
}

function confidenceBadge(c: string) {
  if (c === 'high') return <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">High confidence</span>;
  if (c === 'medium') return <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-yellow-100 text-yellow-700">Medium confidence</span>;
  return <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500">Low confidence</span>;
}

// ─────────────────────────────────────────────
// ADMIN CRUD MODAL
// ─────────────────────────────────────────────
function AdminPriceModal({
  initial,
  marketDetails,
  onClose,
  onSave,
}: {
  initial?: AdminPrice | null;
  marketDetails?: Array<{ name: string; state: string; district: string }>;
  onClose: () => void;
  onSave: (data: Partial<AdminPrice>) => void;
}) {
  const [form, setForm] = useState<Partial<AdminPrice>>(
    initial ?? {
      crop: '',
      market: '',
      state: '',
      district: '',
      minPrice: 0,
      maxPrice: 0,
      modalPrice: 0,
      unit: 'kg',
      demandIndex: 70,
      date: new Date().toISOString().split('T')[0],
      source: 'Admin Entry',
    }
  );

  const handleSelectRegisteredMarket = (selectedName: string) => {
    const found = marketDetails?.find((m) => m.name === selectedName);
    if (found) {
      setForm((p) => ({
        ...p,
        market: found.name,
        state: found.state,
        district: found.district || p.district || '',
      }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-gray-900">{initial ? 'Edit' : 'Add'} Market Price Record</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100"><X className="w-4 h-4" /></button>
        </div>
        {marketDetails && marketDetails.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-purple-700 mb-1">Quick-Fill from Registered Markets</label>
            <select
              value=""
              onChange={(e) => handleSelectRegisteredMarket(e.target.value)}
              className="w-full px-3 py-2 border border-purple-200 bg-purple-50/40 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              <option value="">— Select existing market to auto-fill State & District —</option>
              {marketDetails.map((m) => (
                <option key={`${m.name}-${m.state}`} value={m.name}>
                  {m.name} ({m.district ? `${m.district}, ` : ''}{m.state})
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 text-sm">
          {(['crop', 'market', 'state', 'district', 'source'] as const).map((f) => (
            <div key={f} className={f === 'source' ? 'col-span-2' : ''}>
              <label className="block text-xs font-semibold text-gray-600 mb-1 capitalize">{f}</label>
              <input
                value={(form[f] as string) ?? ''}
                onChange={(e) => setForm((p) => ({ ...p, [f]: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
          ))}
          {(['minPrice', 'maxPrice', 'modalPrice'] as const).map((f) => (
            <div key={f}>
              <label className="block text-xs font-semibold text-gray-600 mb-1 capitalize">{f} (₹)</label>
              <input
                type="number"
                min={0}
                value={(form[f] as number) ?? 0}
                onChange={(e) => setForm((p) => ({ ...p, [f]: parseFloat(e.target.value) || 0 }))}
                className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
          ))}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Unit</label>
            <select
              value={form.unit ?? 'kg'}
              onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm"
            >
              {['kg', 'quintal', 'ton', 'piece'].map((u) => <option key={u}>{u}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">Demand Index (0-100)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.demandIndex ?? 70}
              onChange={(e) => setForm((p) => ({ ...p, demandIndex: parseInt(e.target.value) || 70 }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Date</label>
            <input
              type="date"
              value={(form.date as string)?.split('T')[0] ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
            />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <Button onClick={() => onSave(form)} className="flex-1">
            {initial ? 'Save Changes' : 'Add Record'}
          </Button>
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────
export function MarketIntelligence() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const isAdmin = user?.role === 'admin';
  const isFarmer = user?.role === 'farmer';
  const qc = useQueryClient();

  const invalidateAllMarketQueries = () => {
    qc.invalidateQueries({ queryKey: ['market-crops'] });
    qc.invalidateQueries({ queryKey: ['market-locations'] });
    qc.invalidateQueries({ queryKey: ['market-prices'] });
    qc.invalidateQueries({ queryKey: ['market-trends'] });
    qc.invalidateQueries({ queryKey: ['market-multi-trends'] });
    qc.invalidateQueries({ queryKey: ['market-demand'] });
    qc.invalidateQueries({ queryKey: ['market-forecast'] });
    qc.invalidateQueries({ queryKey: ['market-insights'] });
    qc.invalidateQueries({ queryKey: ['market-recs'] });
    qc.invalidateQueries({ queryKey: ['admin-market-prices'] });
    qc.invalidateQueries({ queryKey: ['admin-market-stats'] });
    qc.invalidateQueries({ queryKey: ['admin-markets'] });
  };

  useEffect(() => {
    if (!socket) return;
    const onMarketUpdate = () => {
      invalidateAllMarketQueries();
    };
    socket.on('market:updated', onMarketUpdate);
    socket.on('market:locations_updated', onMarketUpdate);
    return () => {
      socket.off('market:updated', onMarketUpdate);
      socket.off('market:locations_updated', onMarketUpdate);
    };
  }, [socket]);

  // Filters
  const [crop, setCrop] = useState('Tomato');
  const [state, setState] = useState('');
  const [market, setMarket] = useState('');
  const [period, setPeriod] = useState(30);
  const [sortBy, setSortBy] = useState<'price_high' | 'price_low' | 'market' | 'date'>('price_high');
  const [quantity, setQuantity] = useState(100);
  const [forecastDays, setForecastDays] = useState(7);
  const [activeTab, setActiveTab] = useState<'comparison' | 'trends' | 'demand' | 'forecast' | 'insights' | 'admin'>('comparison');

  // Admin state
  const [adminSubTab, setAdminSubTab] = useState<'prices' | 'markets'>('prices');
  const [adminPage, setAdminPage] = useState(1);
  const [adminCrop, setAdminCrop] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editRecord, setEditRecord] = useState<AdminPrice | null>(null);
  const [newMarketForm, setNewMarketForm] = useState({ name: '', state: '', district: '' });
  const [marketStateFilter, setMarketStateFilter] = useState('');

  // ── Queries ──
  const { data: cropsData } = useQuery<string[]>({
    queryKey: ['market-crops'],
    queryFn: async () => (await api.get('/market/crops')).data.data,
    staleTime: 60000,
  });

  const { data: locData } = useQuery<{
    states: string[];
    markets: string[];
    marketDetails?: Array<{ name: string; state: string; district: string }>;
  }>({
    queryKey: ['market-locations'],
    queryFn: async () => (await api.get('/market/locations')).data.data,
    staleTime: 60000,
  });

  const filteredMarkets = useMemo(() => {
    if (!state) return locData?.markets ?? [];
    if (locData?.marketDetails?.length) {
      return locData.marketDetails.filter((m) => m.state === state).map((m) => m.name);
    }
    return locData?.markets ?? [];
  }, [locData, state]);

  const { data: pricesData, isLoading: loadingPrices, refetch: refetchPrices } = useQuery<{
    prices: MarketPrice[];
    summary: { avgPrice: number; maxPrice: number; minPrice: number; marketCount: number };
    dataNotice: string;
    lastUpdated: string | null;
  }>({
    queryKey: ['market-prices', crop, state, market, sortBy],
    queryFn: async () =>
      (
        await api.get('/market/prices', {
          params: { crop, state: state || undefined, market: market || undefined, sortBy },
        })
      ).data.data,
  });

  const { data: trendsData, isLoading: loadingTrends } = useQuery<{
    crop: string;
    series: TrendPoint[];
    periodDays: number;
    recordCount: number;
    isSampleData: boolean;
  }>({
    queryKey: ['market-trends', crop, period, market],
    queryFn: async () =>
      (await api.get('/market/trends', { params: { crop, period, market: market || undefined } })).data.data,
  });

  const { data: multiData } = useQuery<{
    crop: string;
    markets: string[];
    series: Record<string, string | number>[];
  }>({
    queryKey: ['market-multi-trends', crop, period],
    queryFn: async () => (await api.get('/market/multi-trends', { params: { crop, days: period } })).data.data,
  });

  const { data: demandData, isLoading: loadingDemand } = useQuery<DemandItem[]>({
    queryKey: ['market-demand', state],
    queryFn: async () => (await api.get('/market/demand', { params: { state: state || undefined } })).data.data,
  });

  const { data: forecastData, isLoading: loadingForecast } = useQuery<ForecastData>({
    queryKey: ['market-forecast', crop, market, forecastDays],
    queryFn: async () =>
      (await api.get(`/market/forecast/${encodeURIComponent(crop)}`, { params: { market: market || undefined, days: forecastDays } })).data.data,
  });

  const { data: insightsData, isLoading: loadingInsights } = useQuery<AIInsight[]>({
    queryKey: ['market-insights', crop, state],
    queryFn: async () =>
      (await api.get('/market/insights', { params: { crop, state: state || undefined } })).data.data,
  });

  const { data: recData } = useQuery<{
    hasData: boolean;
    recommendations: Recommendation[];
    disclaimer: string;
  }>({
    queryKey: ['market-recs', crop, state, quantity],
    queryFn: async () =>
      (await api.get('/market/recommendations', { params: { crop, state: state || undefined, quantity } })).data.data,
  });

  // Admin queries
  const { data: adminData, isLoading: loadingAdmin } = useQuery<{
    records: AdminPrice[];
    total: number;
    page: number;
    totalPages: number;
  }>({
    queryKey: ['admin-market-prices', adminPage, adminCrop],
    queryFn: async () =>
      (await api.get('/market/admin/prices', { params: { page: adminPage, limit: 20, crop: adminCrop || undefined } })).data.data,
    enabled: isAdmin,
  });

  const { data: adminStats } = useQuery<{
    totalRecords: number;
    totalCrops: number;
    totalStates: number;
    totalMarkets: number;
    sampleDataRecords: number;
    realDataRecords: number;
    latestDataDate: string | null;
    crops: string[];
    states: string[];
    markets: string[];
  }>({
    queryKey: ['admin-market-stats'],
    queryFn: async () => (await api.get('/market/admin/stats')).data.data,
    enabled: isAdmin,
  });

  const { data: adminMarkets, isLoading: loadingMarkets } = useQuery<RegisteredMarket[]>({
    queryKey: ['admin-markets'],
    queryFn: async () => (await api.get('/market/admin/markets')).data.data,
    enabled: isAdmin,
  });

  // Admin mutations
  const createMut = useMutation({
    mutationFn: async (data: Partial<AdminPrice>) => api.post('/market/admin/prices', data),
    onSuccess: () => { toast.success('Record created & synced in real time'); invalidateAllMarketQueries(); setShowModal(false); },
    onError: () => toast.error('Failed to create record'),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<AdminPrice> }) =>
      api.put(`/market/admin/prices/${id}`, data),
    onSuccess: () => { toast.success('Record updated & synced in real time'); invalidateAllMarketQueries(); setShowModal(false); setEditRecord(null); },
    onError: () => toast.error('Failed to update record'),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => api.delete(`/market/admin/prices/${id}`),
    onSuccess: () => { toast.success('Record deleted & synced in real time'); invalidateAllMarketQueries(); },
    onError: () => toast.error('Failed to delete record'),
  });

  const createMarketMut = useMutation({
    mutationFn: async (data: { name: string; state: string; district: string }) =>
      api.post('/market/admin/markets', data),
    onSuccess: () => {
      toast.success('Market & state added and synced in real time');
      setNewMarketForm({ name: '', state: '', district: '' });
      invalidateAllMarketQueries();
    },
    onError: () => toast.error('Failed to add market'),
  });

  const deleteMarketMut = useMutation({
    mutationFn: async (id: string) => api.delete(`/market/admin/markets/${id}`),
    onSuccess: () => {
      toast.success('Market removed');
      invalidateAllMarketQueries();
    },
    onError: () => toast.error('Failed to remove market'),
  });

  // Combined forecast chart data
  const forecastChartData = useMemo(() => {
    if (!trendsData?.series || !forecastData?.forecast) return [];
    const hist = trendsData.series.slice(-15).map((p) => ({
      date: p.date.slice(5),
      actual: p.avgModal,
      predicted: null as number | null,
      lower: null as number | null,
      upper: null as number | null,
    }));
    const fcast = forecastData.forecast.map((p) => ({
      date: p.date.slice(5),
      actual: null as number | null,
      predicted: p.predictedPrice,
      lower: p.lowerBound,
      upper: p.upperBound,
    }));
    return [...hist, ...fcast];
  }, [trendsData, forecastData]);

  const themeColor = isAdmin ? '#7c3aed' : isFarmer ? '#16a34a' : '#2563eb';
  const themeGlass = isAdmin ? 'border-purple-200 bg-purple-50/40' : isFarmer ? 'border-green-200 bg-green-50/40' : 'border-blue-200 bg-blue-50/40';

  const TABS = [
    { id: 'comparison', label: 'Price Comparison', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'trends', label: 'Historical Trends', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'demand', label: 'Demand Analysis', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'forecast', label: 'AI Forecast', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'insights', label: 'AI Insights', icon: <Star className="w-3.5 h-3.5" /> },
    ...(isAdmin ? [{ id: 'admin', label: 'Data Management', icon: <Database className="w-3.5 h-3.5" /> }] : []),
  ] as const;

  return (
    <div className="space-y-5 pb-10">
      {/* ── Hero Banner ── */}
      <div
        className="rounded-2xl p-6 sm:p-7 text-white shadow-xl"
        style={{ background: `linear-gradient(135deg, ${themeColor}dd, ${themeColor}99)` }}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold tracking-wider bg-white/15 border border-white/20">
              📊 AI-BASED MARKET INTELLIGENCE
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Agricultural Market Intelligence</h1>
            <p className="text-sm text-white/85 max-w-xl">
              Real-time crop price comparison, historical trends, demand analysis, AI-powered market recommendations and price forecasting.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pricesData?.lastUpdated && (
              <span className="flex items-center gap-1.5 text-xs bg-white/15 border border-white/20 rounded-full px-3 py-1.5">
                <Clock className="w-3 h-3" />
                Data: {new Date(pricesData.lastUpdated).toLocaleDateString('en-IN')}
              </span>
            )}
            <button
              onClick={() => { refetchPrices(); toast.success('Prices refreshed'); }}
              className="flex items-center gap-1.5 text-xs bg-white/15 border border-white/20 rounded-full px-3 py-1.5 hover:bg-white/25 transition"
            >
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
          </div>
        </div>
      </div>

      {/* ── Global Filters ── */}
      <div className={`bg-white/90 backdrop-blur-md rounded-2xl p-4 sm:p-5 shadow-md border ${themeGlass}`}>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Crop</label>
            <select
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2"
              style={{ '--tw-ring-color': themeColor } as React.CSSProperties}
            >
              {(cropsData ?? ['Tomato', 'Onion', 'Potato', 'Rice', 'Wheat']).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="flex-1 min-w-[130px]">
            <label className="block text-xs font-semibold text-gray-600 mb-1">State</label>
            <select
              value={state}
              onChange={(e) => {
                const nextState = e.target.value;
                setState(nextState);
                if (nextState && market && locData?.marketDetails?.length) {
                  const valid = locData.marketDetails.some((m) => m.state === nextState && m.name === market);
                  if (!valid) setMarket('');
                }
              }}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2"
            >
              <option value="">All States</option>
              {(locData?.states ?? []).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[140px]">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Market</label>
            <select
              value={market}
              onChange={(e) => setMarket(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2"
            >
              <option value="">All Markets{state ? ` (${filteredMarkets.length})` : ''}</option>
              {filteredMarkets.map((m) => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[110px]">
            <label className="block text-xs font-semibold text-gray-600 mb-1">Period</label>
            <select
              value={period}
              onChange={(e) => setPeriod(parseInt(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm"
            >
              {[7, 14, 30, 60, 90].map((d) => <option key={d} value={d}>{d}D</option>)}
            </select>
          </div>
          {isFarmer && (
            <div className="flex-1 min-w-[110px]">
              <label className="block text-xs font-semibold text-gray-600 mb-1">Quantity (kg)</label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 100)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2"
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Summary Stat Cards ── */}
      {pricesData && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Avg Price', value: `₹${pricesData.summary.avgPrice}`, sub: `per ${pricesData.prices[0]?.unit ?? 'kg'}`, icon: '💰', color: 'green' },
            { label: 'Highest Price', value: `₹${pricesData.summary.maxPrice}`, sub: pricesData.prices.find((p) => p.isHighest)?.market ?? '', icon: '📈', color: 'blue' },
            { label: 'Lowest Price', value: `₹${pricesData.summary.minPrice}`, sub: pricesData.prices.find((p) => p.isLowest)?.market ?? '', icon: '📉', color: 'orange' },
            { label: 'Markets', value: pricesData.summary.marketCount, sub: 'with available data', icon: '🏪', color: 'purple' },
          ].map((s) => (
            <div key={s.label} className="bg-white/92 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70">
              <div className="text-2xl mb-1">{s.icon}</div>
              <div className="text-xl font-extrabold text-gray-900">{s.value}</div>
              <div className="text-xs font-semibold text-gray-500 mt-0.5">{s.label}</div>
              {s.sub && <div className="text-[11px] text-gray-400 truncate mt-0.5">{s.sub}</div>}
            </div>
          ))}
        </div>
      )}

      {/* ── Tab Navigation ── */}
      <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-md border border-white/70 overflow-hidden">
        <div className="flex overflow-x-auto border-b border-gray-100">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`flex items-center gap-2 px-4 py-3.5 text-xs font-semibold whitespace-nowrap transition-all border-b-2 ${
                activeTab === tab.id
                  ? 'border-current text-white'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
              style={activeTab === tab.id ? { backgroundColor: themeColor, borderBottomColor: themeColor } : {}}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-5 sm:p-6">

          {/* ═══════════════════════════════════
              TAB 1: PRICE COMPARISON
          ═══════════════════════════════════ */}
          {activeTab === 'comparison' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-gray-900 text-lg">Market Price Comparison — {crop}</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Modal prices across markets. Sorted by {sortBy.replace('_', ' ')}.</p>
                </div>
                <div className="flex gap-2">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-semibold"
                  >
                    <option value="price_high">Highest Price First</option>
                    <option value="price_low">Lowest Price First</option>
                    <option value="market">Market Name</option>
                    <option value="date">Latest Update</option>
                  </select>
                </div>
              </div>

              {loadingPrices ? (
                <Loading text="Loading market prices…" />
              ) : !pricesData?.prices.length ? (
                <div className="text-center py-16 text-gray-400">
                  <BarChart3 className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>No price data found for <strong>{crop}</strong>{state ? ` in ${state}` : ''}.</p>
                </div>
              ) : (
                <>
                  {/* Bar Chart */}
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={pricesData.prices.slice(0, 12)} margin={{ top: 8, right: 8, left: 0, bottom: 40 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="market" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" interval={0} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                        <Tooltip formatter={(v: number) => [`₹${v}`, 'Modal Price']} />
                        <Bar dataKey="modalPrice" fill={themeColor} radius={[6, 6, 0, 0]} name="Modal Price" />
                        <Bar dataKey="minPrice" fill={`${themeColor}55`} radius={[4, 4, 0, 0]} name="Min Price" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Cards Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
                    {pricesData.prices.map((p) => (
                      <div
                        key={p._id}
                        className={`relative rounded-xl border p-4 space-y-2 transition hover:shadow-md ${
                          p.isHighest
                            ? 'border-green-300 bg-green-50/60'
                            : p.isLowest
                              ? 'border-orange-200 bg-orange-50/40'
                              : 'border-gray-100 bg-white'
                        }`}
                      >
                        {p.isHighest && (
                          <span className="absolute top-2 right-2 bg-green-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            🏆 Highest
                          </span>
                        )}
                        {p.isLowest && (
                          <span className="absolute top-2 right-2 bg-orange-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            ⬇ Lowest
                          </span>
                        )}
                        <div className="flex items-start gap-2">
                          <MapPin className="w-3.5 h-3.5 text-gray-400 mt-0.5 shrink-0" />
                          <div>
                            <p className="font-bold text-gray-900 text-sm leading-tight">{p.market}</p>
                            <p className="text-xs text-gray-500">{p.district}, {p.state}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="text-xl font-extrabold text-gray-900">₹{p.modalPrice}</p>
                            <p className="text-xs text-gray-400">per {p.unit} (modal)</p>
                          </div>
                          {p.priceDiff !== null && p.priceDiff !== undefined && (
                            <div
                              className={`flex items-center gap-1 text-sm font-bold ml-auto ${
                                p.priceDiff > 0 ? 'text-green-600' : p.priceDiff < 0 ? 'text-red-500' : 'text-gray-400'
                              }`}
                            >
                              {p.priceDiff > 0 ? <ArrowUpRight className="w-4 h-4" /> : p.priceDiff < 0 ? <ArrowDownRight className="w-4 h-4" /> : null}
                              {p.priceDiff > 0 ? '+' : ''}{p.priceDiff}
                              {p.pctChange !== null && p.pctChange !== undefined && (
                                <span className="text-xs font-normal ml-1">({p.pctChange > 0 ? '+' : ''}{p.pctChange}%)</span>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2 text-[11px] text-gray-400">
                          <span>Min: ₹{p.minPrice}</span>
                          <span>·</span>
                          <span>Max: ₹{p.maxPrice}</span>
                          <span>·</span>
                          <span>Demand: {p.demandIndex}/100</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px] text-gray-400">
                          <Clock className="w-3 h-3" />
                          {new Date(p.date).toLocaleDateString('en-IN')}
                          {p.isSampleData && (
                            <span className="ml-1 px-1.5 py-0.5 bg-amber-100 text-amber-700 font-semibold rounded-full">Sample Data</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Notice */}
                  <div className="flex items-start gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{pricesData.dataNotice}</span>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════
              TAB 2: HISTORICAL TRENDS
          ═══════════════════════════════════ */}
          {activeTab === 'trends' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-extrabold text-gray-900 text-lg">Historical Price Trends — {crop}</h2>
                <p className="text-xs text-gray-500 mt-0.5">Average modal price, min/max range, and 7-day moving average over the selected period.</p>
              </div>

              {loadingTrends ? (
                <Loading text="Loading trend data…" />
              ) : !trendsData?.series.length ? (
                <div className="text-center py-16 text-gray-400">
                  <TrendingUp className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p>No historical data found for <strong>{crop}</strong>.</p>
                </div>
              ) : (
                <>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={trendsData.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={themeColor} stopOpacity={0.2} />
                            <stop offset="95%" stopColor={themeColor} stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                        <Tooltip
                          formatter={(v: number, name: string) => [`₹${v}`, name]}
                          labelFormatter={(l) => `Date: ${l}`}
                        />
                        <Legend />
                        <Area type="monotone" dataKey="avgModal" stroke={themeColor} fill="url(#priceGrad)" strokeWidth={2} name="Avg Modal Price" dot={false} />
                        <Line type="monotone" dataKey="ma7" stroke="#f59e0b" strokeWidth={1.5} dot={false} name="7-Day MA" strokeDasharray="4 4" />
                        <Line type="monotone" dataKey="max" stroke="#94a3b8" strokeWidth={1} dot={false} name="Max" strokeDasharray="2 2" />
                        <Line type="monotone" dataKey="min" stroke="#94a3b8" strokeWidth={1} dot={false} name="Min" strokeDasharray="2 2" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Multi-market comparison */}
                  {multiData && multiData.markets.length > 1 && (
                    <div>
                      <h3 className="font-bold text-gray-800 mb-3 text-sm">Multi-Market Price Comparison</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={multiData.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                            <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => String(d).slice(5)} />
                            <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                            <Tooltip formatter={(v: number, name: string) => [`₹${v}`, name]} />
                            <Legend wrapperStyle={{ fontSize: 10 }} />
                            {multiData.markets.slice(0, 6).map((m, i) => (
                              <Line
                                key={m}
                                type="monotone"
                                dataKey={m}
                                stroke={MARKET_COLORS[i % MARKET_COLORS.length]}
                                strokeWidth={1.5}
                                dot={false}
                                connectNulls
                              />
                            ))}
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-gray-400">
                    {trendsData.recordCount} records over {trendsData.periodDays} days.
                    {trendsData.isSampleData && ' Sample dataset – not real-time Agmarknet.'}
                  </p>
                </>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════
              TAB 3: DEMAND ANALYSIS
          ═══════════════════════════════════ */}
          {activeTab === 'demand' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-extrabold text-gray-900 text-lg">Crop Demand Analysis</h2>
                <p className="text-xs text-gray-500 mt-0.5">Demand classification based on market dataset demand indices and platform activity.</p>
              </div>

              {loadingDemand ? (
                <Loading text="Analyzing demand data…" />
              ) : !demandData?.length ? (
                <div className="text-center py-16 text-gray-400">No demand data available.</div>
              ) : (
                <div className="space-y-3">
                  {demandData.map((item) => (
                    <div key={item.crop} className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-sm transition">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0`}
                            style={{ backgroundColor: item.demandLevel === 'HIGH' ? '#16a34a' : item.demandLevel === 'MEDIUM' ? '#d97706' : '#dc2626' }}
                          >
                            {item.crop.slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-gray-900">{item.crop}</span>
                              <Badge color={demandBadgeColor(item.demandLevel)}>{item.demandLevel} DEMAND</Badge>
                              <span className="text-xs text-gray-500">{trendIcon(item.trendDirection)} {item.trendDirection}</span>
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5">{item.cropCategory} · {item.marketsCount} markets</p>
                          </div>
                        </div>
                        <div className="flex gap-4 text-sm">
                          <div>
                            <div className="text-xs text-gray-400">Avg Price</div>
                            <div className="font-bold text-gray-900">₹{item.avgPrice}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-400">Demand Index</div>
                            <div className="font-bold text-gray-900">{item.demandIndex}/100</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-400">Active Listings</div>
                            <div className="font-bold text-gray-900">{item.activeListings}</div>
                          </div>
                        </div>
                      </div>
                      {/* Demand bar */}
                      <div className="mt-3">
                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${item.demandIndex}%`,
                              backgroundColor: item.demandLevel === 'HIGH' ? '#16a34a' : item.demandLevel === 'MEDIUM' ? '#d97706' : '#dc2626',
                            }}
                          />
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-2">{item.explanation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════
              TAB 4: AI FORECAST
          ═══════════════════════════════════ */}
          {activeTab === 'forecast' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-gray-900 text-lg">AI Price Forecast — {crop}</h2>
                  <p className="text-xs text-gray-500 mt-0.5">OLS Linear Trend Regression on historical modal prices.</p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold text-gray-600">Forecast:</label>
                  {[7, 15, 30].map((d) => (
                    <button
                      key={d}
                      onClick={() => setForecastDays(d)}
                      className={`px-3 py-1 rounded-full text-xs font-bold border transition ${
                        forecastDays === d ? 'text-white border-transparent' : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                      style={forecastDays === d ? { backgroundColor: themeColor } : {}}
                    >
                      {d}D
                    </button>
                  ))}
                </div>
              </div>

              {loadingForecast ? (
                <Loading text="Running forecast model…" />
              ) : !forecastData?.hasEnoughData ? (
                <div className="text-center py-12 text-gray-400">
                  <Zap className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="font-semibold">Insufficient Data</p>
                  <p className="text-sm">{forecastData?.message ?? 'Need at least 5 historical data points.'}</p>
                </div>
              ) : (
                <>
                  {/* Summary cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Current Avg', value: `₹${forecastData.currentAvgModalPrice}`, sub: 'modal price' },
                      { label: `${forecastDays}D Forecast`, value: `₹${forecastData.predictedEndPrice}`, sub: forecastData.trendDirection },
                      {
                        label: 'Expected Change',
                        value: `${(forecastData.changeAmt ?? 0) > 0 ? '+' : ''}₹${forecastData.changeAmt}`,
                        sub: `${(forecastData.changePct ?? 0) > 0 ? '+' : ''}${forecastData.changePct}%`,
                      },
                      { label: 'Model Confidence', value: `${forecastData.confidencePercent}%`, sub: `MAE: ₹${forecastData.mae}` },
                    ].map((s) => (
                      <div key={s.label} className="bg-white rounded-xl border border-gray-100 p-3 text-center">
                        <div className="text-lg font-extrabold text-gray-900">{s.value}</div>
                        <div className="text-xs font-semibold text-gray-500">{s.label}</div>
                        <div className="text-[11px] text-gray-400">{s.sub}</div>
                      </div>
                    ))}
                  </div>

                  {/* Combined actual + forecast chart */}
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={forecastChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${v}`} />
                        <Tooltip formatter={(v: number, name: string) => [`₹${v}`, name]} />
                        <Legend />
                        <ReferenceLine x={forecastChartData[forecastChartData.length - (forecastData.forecastDays ?? 7) - 1]?.date} stroke="#94a3b8" strokeDasharray="4 2" label={{ value: 'Forecast →', fontSize: 10 }} />
                        <Line type="monotone" dataKey="actual" stroke={themeColor} strokeWidth={2} dot={false} name="Historical" connectNulls={false} />
                        <Line type="monotone" dataKey="predicted" stroke="#f59e0b" strokeWidth={2} strokeDasharray="5 3" dot={false} name="Predicted" connectNulls={false} />
                        <Line type="monotone" dataKey="upper" stroke="#94a3b8" strokeWidth={1} strokeDasharray="2 2" dot={false} name="Upper Bound" connectNulls={false} />
                        <Line type="monotone" dataKey="lower" stroke="#94a3b8" strokeWidth={1} strokeDasharray="2 2" dot={false} name="Lower Bound" connectNulls={false} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Model info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-xs">
                      <p className="font-bold text-blue-800 mb-1">🤖 Model Details</p>
                      <p className="text-blue-700">Model: {forecastData.model}</p>
                      <p className="text-blue-700">Training points: {forecastData.dataPoints}</p>
                      <p className="text-blue-700">Trend: {forecastData.trendDirection} ({forecastData.slopePerDay && forecastData.slopePerDay > 0 ? '+' : ''}₹{forecastData.slopePerDay}/day)</p>
                      <p className="text-blue-600 mt-1">{forecastData.uncertaintyNote}</p>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs">
                      <p className="font-bold text-amber-800 mb-1">⚠️ Important Disclaimer</p>
                      <p className="text-amber-700">{forecastData.disclaimer}</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════
              TAB 5: AI INSIGHTS + RECOMMENDATIONS
          ═══════════════════════════════════ */}
          {activeTab === 'insights' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-extrabold text-gray-900 text-lg">AI Market Insights — {crop}</h2>
                <p className="text-xs text-gray-500 mt-0.5">Data-driven insights generated from available market records.</p>
              </div>

              {/* AI Insights */}
              {loadingInsights ? (
                <Loading text="Generating AI insights…" />
              ) : (
                <div className="space-y-3">
                  {(insightsData ?? []).map((ins) => (
                    <div
                      key={ins.id}
                      className={`rounded-xl border p-4 space-y-1.5 ${
                        ins.type === 'warning'
                          ? 'bg-amber-50 border-amber-200'
                          : ins.type === 'recommendation'
                            ? 'bg-green-50 border-green-200'
                            : ins.type === 'trend'
                              ? 'bg-blue-50 border-blue-100'
                              : 'bg-white border-gray-100'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span className="text-xl shrink-0">{ins.icon}</span>
                        <div className="flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-gray-900 text-sm">{ins.title}</p>
                            {confidenceBadge(ins.confidence)}
                            {!ins.dataSupported && (
                              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-600">No data</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-600 mt-1 leading-relaxed">{ins.body}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Market Recommendations */}
              {(isFarmer || isAdmin) && (
                <div>
                  <h3 className="font-bold text-gray-800 text-sm mb-3">🏆 Recommended Markets for Selling {crop}</h3>
                  {!recData?.hasData ? (
                    <div className="text-center py-8 text-gray-400 text-sm">No recommendation data available.</div>
                  ) : (
                    <div className="space-y-3">
                      {recData.recommendations.slice(0, 5).map((r) => (
                        <div
                          key={r.market}
                          className={`rounded-xl border p-4 ${r.isTopPick ? 'border-green-300 bg-green-50/60' : 'border-gray-100 bg-white'}`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-extrabold shrink-0`}
                                style={{ backgroundColor: r.isTopPick ? '#16a34a' : themeColor }}
                              >
                                #{r.rank}
                              </div>
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-gray-900">{r.market}</span>
                                  {r.isTopPick && <Badge color="green">Top Pick</Badge>}
                                  <Badge color={demandBadgeColor(r.demandLevel)}>{r.demandLevel}</Badge>
                                  <span className="text-xs">{r.trendEmoji} {r.trend}</span>
                                </div>
                                <p className="text-xs text-gray-500">{r.district}, {r.state}</p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-lg font-extrabold text-gray-900">₹{r.modalPrice}/{r.unit}</div>
                              <div className="text-xs text-gray-500">Score: {r.score}/100</div>
                              <div className="text-xs text-gray-500">Est. gross: ₹{r.grossValue.toLocaleString('en-IN')}</div>
                            </div>
                          </div>
                          <p className="text-xs text-gray-500 mt-2 leading-relaxed">{r.reason}</p>
                          {r.isSampleData && <p className="text-[10px] text-amber-600 mt-1">📌 Based on sample dataset</p>}
                        </div>
                      ))}
                      <p className="text-xs text-gray-400 italic">{recData.disclaimer}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════
              TAB 6: ADMIN DATA MANAGEMENT
          ═══════════════════════════════════ */}
          {activeTab === 'admin' && isAdmin && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-extrabold text-gray-900 text-lg">Market Data & Locations Management</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Add markets with states or update crop price records — changes sync to all users in real time.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex rounded-xl bg-purple-50 p-1 border border-purple-100">
                    <button
                      onClick={() => setAdminSubTab('prices')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        adminSubTab === 'prices' ? 'bg-purple-600 text-white shadow-sm' : 'text-purple-700 hover:bg-purple-100'
                      }`}
                    >
                      Price Records
                    </button>
                    <button
                      onClick={() => setAdminSubTab('markets')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        adminSubTab === 'markets' ? 'bg-purple-600 text-white shadow-sm' : 'text-purple-700 hover:bg-purple-100'
                      }`}
                    >
                      Markets &amp; States ({adminMarkets?.length ?? adminStats?.totalMarkets ?? 0})
                    </button>
                  </div>
                  {adminSubTab === 'prices' && (
                    <Button onClick={() => { setEditRecord(null); setShowModal(true); }} className="shrink-0">
                      <Plus className="w-4 h-4 mr-1" /> Add Record
                    </Button>
                  )}
                </div>
              </div>

              {/* Admin Stats */}
              {adminStats && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Total Records', value: adminStats.totalRecords },
                    { label: 'Crops', value: adminStats.totalCrops },
                    { label: 'Markets', value: adminStats.totalMarkets },
                    { label: 'States', value: adminStats.totalStates },
                  ].map((s) => (
                    <div key={s.label} className="bg-purple-50 rounded-xl border border-purple-100 p-3 text-center">
                      <div className="text-xl font-extrabold text-purple-900">{s.value.toLocaleString()}</div>
                      <div className="text-xs text-purple-600">{s.label}</div>
                    </div>
                  ))}
                </div>
              )}

              {adminSubTab === 'markets' ? (
                <div className="space-y-4">
                  {/* Add Market + State Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newMarketForm.name.trim() || !newMarketForm.state.trim() || !newMarketForm.district.trim()) {
                        toast.error('Please enter Market Name, State, and District');
                        return;
                      }
                      createMarketMut.mutate(newMarketForm);
                    }}
                    className="bg-purple-50/60 border border-purple-200 rounded-2xl p-4 space-y-3"
                  >
                    <h3 className="text-sm font-bold text-purple-900 flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-purple-600" /> Add New Market &amp; State (Real-Time)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">Market Name</label>
                        <input
                          value={newMarketForm.name}
                          onChange={(e) => setNewMarketForm((p) => ({ ...p, name: e.target.value }))}
                          placeholder="e.g. Hubballi APMC"
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">State</label>
                        <input
                          list="existing-states-list"
                          value={newMarketForm.state}
                          onChange={(e) => setNewMarketForm((p) => ({ ...p, state: e.target.value }))}
                          placeholder="e.g. Karnataka"
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                        />
                        <datalist id="existing-states-list">
                          {(locData?.states ?? []).map((s) => <option key={s} value={s} />)}
                        </datalist>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1">District</label>
                        <input
                          value={newMarketForm.district}
                          onChange={(e) => setNewMarketForm((p) => ({ ...p, district: e.target.value }))}
                          placeholder="e.g. Dharwad"
                          className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
                        />
                      </div>
                      <div className="flex items-end">
                        <Button type="submit" disabled={createMarketMut.isPending} className="w-full">
                          <Plus className="w-4 h-4 mr-1" />
                          {createMarketMut.isPending ? 'Adding…' : 'Add Market'}
                        </Button>
                      </div>
                    </div>
                  </form>

                  {/* Filter Markets by State */}
                  <div className="flex items-center justify-between gap-3">
                    <select
                      value={marketStateFilter}
                      onChange={(e) => setMarketStateFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold"
                    >
                      <option value="">All States ({locData?.states?.length ?? 0})</option>
                      {(locData?.states ?? []).map((s) => <option key={s}>{s}</option>)}
                    </select>
                    <span className="text-xs text-gray-500">
                      Showing {(adminMarkets ?? []).filter((m) => !marketStateFilter || m.state === marketStateFilter).length} markets
                    </span>
                  </div>

                  {/* Registered Markets Table */}
                  {loadingMarkets ? (
                    <Loading text="Loading markets…" />
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-gray-100">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-purple-50 text-purple-700 font-semibold">
                          <tr>
                            <th className="px-3 py-2.5">Market Name</th>
                            <th className="px-3 py-2.5">State</th>
                            <th className="px-3 py-2.5">District</th>
                            <th className="px-3 py-2.5">Status</th>
                            <th className="px-3 py-2.5 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {(adminMarkets ?? [])
                            .filter((m) => !marketStateFilter || m.state === marketStateFilter)
                            .map((m) => (
                              <tr key={m._id} className="hover:bg-purple-50/30">
                                <td className="px-3 py-2.5 font-semibold text-gray-900">{m.name}</td>
                                <td className="px-3 py-2.5">{m.state}</td>
                                <td className="px-3 py-2.5">{m.district}</td>
                                <td className="px-3 py-2.5">
                                  <span className="bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-semibold">Active</span>
                                </td>
                                <td className="px-3 py-2.5 text-right">
                                  <button
                                    onClick={() => {
                                      if (window.confirm(`Remove ${m.name} (${m.state}) from registered markets?`)) {
                                        deleteMarketMut.mutate(m._id);
                                      }
                                    }}
                                    className="p-1 rounded-lg hover:bg-red-100 text-red-500"
                                    title="Delete market"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  {adminStats && (
                    <div className="flex gap-3 text-xs text-gray-500 bg-gray-50 rounded-xl p-3">
                      <Info className="w-4 h-4 shrink-0 text-gray-400" />
                      <span>
                        Sample data records: {adminStats.sampleDataRecords} · Real data records: {adminStats.realDataRecords} ·
                        Latest: {adminStats.latestDataDate ? new Date(adminStats.latestDataDate).toLocaleDateString('en-IN') : 'N/A'}
                      </span>
                    </div>
                  )}

                  {/* Search */}
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                      <input
                        value={adminCrop}
                        onChange={(e) => { setAdminCrop(e.target.value); setAdminPage(1); }}
                        placeholder="Filter by crop…"
                        className="pl-8 pr-3 py-2 rounded-xl border border-gray-200 text-sm w-full focus:outline-none focus:ring-2 focus:ring-purple-400"
                      />
                    </div>
                  </div>

                  {/* Table */}
                  {loadingAdmin ? (
                    <Loading text="Loading records…" />
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-gray-100">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-purple-50 text-purple-700 font-semibold">
                          <tr>
                            {['Crop', 'Market', 'State', 'Modal ₹', 'Min', 'Max', 'Date', 'Source', 'Actions'].map((h) => (
                              <th key={h} className="px-3 py-2.5 whitespace-nowrap">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                          {(adminData?.records ?? []).map((r) => (
                            <tr key={r._id} className="hover:bg-purple-50/30">
                              <td className="px-3 py-2 font-semibold">{r.crop}</td>
                              <td className="px-3 py-2 max-w-[120px] truncate">{r.market}</td>
                              <td className="px-3 py-2">{r.state}</td>
                              <td className="px-3 py-2 font-bold">₹{r.modalPrice}</td>
                              <td className="px-3 py-2">₹{r.minPrice}</td>
                              <td className="px-3 py-2">₹{r.maxPrice}</td>
                              <td className="px-3 py-2 whitespace-nowrap">{new Date(r.date).toLocaleDateString('en-IN')}</td>
                              <td className="px-3 py-2">
                                {r.isSampleData ? (
                                  <span className="bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded-full font-semibold">Sample</span>
                                ) : (
                                  <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full font-semibold">Real</span>
                                )}
                              </td>
                              <td className="px-3 py-2">
                                <div className="flex gap-1">
                                  <button
                                    onClick={() => { setEditRecord(r); setShowModal(true); }}
                                    className="p-1 rounded-lg hover:bg-purple-100 text-purple-600"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (window.confirm(`Delete record for ${r.crop} at ${r.market}?`)) {
                                        deleteMut.mutate(r._id);
                                      }
                                    }}
                                    className="p-1 rounded-lg hover:bg-red-100 text-red-500"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Pagination */}
                  {adminData && adminData.totalPages > 1 && (
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>Page {adminData.page} of {adminData.totalPages} ({adminData.total} records)</span>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => setAdminPage((p) => Math.max(1, p - 1))} disabled={adminPage === 1}>Prev</Button>
                        <Button size="sm" variant="outline" onClick={() => setAdminPage((p) => Math.min(adminData.totalPages, p + 1))} disabled={adminPage === adminData.totalPages}>Next</Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Admin Modal */}
      {showModal && isAdmin && (
        <AdminPriceModal
          initial={editRecord}
          marketDetails={locData?.marketDetails}
          onClose={() => { setShowModal(false); setEditRecord(null); }}
          onSave={(data) => {
            if (editRecord) {
              updateMut.mutate({ id: editRecord._id, data });
            } else {
              createMut.mutate(data);
            }
          }}
        />
      )}
    </div>
  );
}
