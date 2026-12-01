import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { Card, Badge, Button, Loading, EmptyState, PageBanner } from '../../components/ui/UI';
import { CROP_CATEGORIES, INDIAN_STATES } from '../../config/constants';
import { Product } from '../../types';
import { Search, MapPin, Gavel, Sprout, Calendar } from 'lucide-react';

export function Marketplace() {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('All');
  const [state, setState] = useState('All');
  const [qualityGrade, setQualityGrade] = useState('All');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const q = searchParams.get('search') || '';
    setSearch(q);
    setPage(1);
  }, [searchParams]);

  const { data, isLoading } = useQuery<{
    products: Product[];
    pagination: { page: number; pages: number; total: number };
  }>({
    queryKey: ['marketplace', search, category, state, qualityGrade, sort, page],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: '12',
        sort,
      });
      if (search) params.set('search', search);
      if (category !== 'All') params.set('category', category);
      if (state !== 'All') params.set('state', state);
      if (qualityGrade !== 'All') params.set('qualityGrade', qualityGrade);
      return (await api.get(`/products?${params.toString()}`)).data.data;
    },
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="blue"
        badge="LIVE AGRICULTURAL EXCHANGE"
        title={t('liveMarketplace')}
        subtitle="Browse verified farm harvests across India and compete with real-time transparent bids."
        actions={
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t('searchCrops')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/20 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
            />
          </div>
        }
      />

      {/* Quick Category Pills */}
      <div className="flex flex-wrap gap-2">
        {['All', ...CROP_CATEGORIES.slice(0, 8)].map((cat) => (
          <button
            key={cat}
            onClick={() => {
              setCategory(cat);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              category === cat
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white border border-gray-200 text-gray-700 hover:border-blue-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Filters */}
      <Card accent="blue" className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 p-4">
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-gray-200 text-sm font-medium">
          <option value="All">All Crops</option>
          {CROP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select value={state} onChange={(e) => { setState(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-gray-200 text-sm font-medium">
          <option value="All">All States</option>
          {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>

        <select value={qualityGrade} onChange={(e) => { setQualityGrade(e.target.value); setPage(1); }} className="px-3 py-2 rounded-xl border border-gray-200 text-sm font-medium">
          <option value="All">All Quality Grades</option>
          <option value="A">Grade A (Premium)</option>
          <option value="B">Grade B (Standard)</option>
          <option value="C">Grade C (Commercial)</option>
        </select>

        <select value={sort} onChange={(e) => setSort(e.target.value)} className="px-3 py-2 rounded-xl border border-gray-200 text-sm font-medium">
          <option value="newest">Newest First</option>
          <option value="highest_bid">Highest Bid</option>
          <option value="price_asc">Lowest Min Price</option>
          <option value="price_desc">Highest Min Price</option>
        </select>
      </Card>

      {isLoading ? (
        <Loading text="Loading live produce listings..." />
      ) : !data || data.products.length === 0 ? (
        <EmptyState
          title="No matching produce found"
          description="Try clearing your filters or check back soon for new farmer harvests."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.products.map((p) => {
              const farmerName = typeof p.farmerId === 'object' ? p.farmerId.name : 'Verified Farmer';
              return (
                <Card key={p._id} className="flex flex-col justify-between hover:shadow-lg hover:border-blue-300 border-gray-200">
                  <div>
                    <div className="h-40 rounded-xl bg-gradient-to-br from-[#D8F3DC] to-[#B7E4C7] flex items-center justify-center mb-4 relative overflow-hidden">
                      {p.images && p.images.length > 0 ? (
                        <img src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                      ) : (
                        <Sprout className="w-12 h-12 text-[#1B4332]/60" />
                      )}
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        <Badge color="green">{p.category}</Badge>
                        <Badge color="blue">Grade {p.qualityGrade}</Badge>
                      </div>
                      {p.isDemo && (
                        <span className="absolute top-3 right-3 text-[10px] font-bold bg-white/90 text-gray-700 px-2 py-0.5 rounded-full">
                          DEMO
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-extrabold text-gray-900 line-clamp-1">{p.title}</h3>
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-green-700" /> {p.location}, {p.state} • By {farmerName}
                    </p>
                    <p className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> Harvest: {new Date(p.harvestDate).toLocaleDateString('en-IN')}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2 bg-blue-50/50 border border-blue-100 rounded-xl p-3 text-xs">
                      <div>
                        <p className="text-gray-500">Available Qty</p>
                        <p className="font-bold text-gray-900">{p.quantity} {p.quantityUnit}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Min / Expected</p>
                        <p className="font-bold text-gray-900">₹{p.minimumPrice} – ₹{p.expectedPrice}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-gray-500 font-semibold">Current Highest Bid</p>
                      <p className="text-xl font-extrabold text-blue-700">
                        {p.currentHighestBid > 0 ? `₹${p.currentHighestBid}/${p.quantityUnit}` : `₹${p.minimumPrice} (Base)`}
                      </p>
                      <p className="text-xs text-emerald-700 font-semibold">{p.totalBids} bids</p>
                    </div>
                    <Link to={`/buyer/marketplace/${p._id}`}>
                      <Button size="sm" variant="blue">
                        <Gavel className="w-3.5 h-3.5" /> Bid Now
                      </Button>
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>

          {data.pagination.pages > 1 && (
            <div className="flex justify-center gap-2 pt-4">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <span className="px-4 py-2 text-sm font-medium text-gray-700">
                Page {page} of {data.pagination.pages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= data.pagination.pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
