import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Badge, Button, Loading, EmptyState } from '../../components/ui/UI';
import { Product, Reward, Transaction, AppNotification } from '../../types';
import {
  Package,
  Gavel,
  Gift,
  IndianRupee,
  PlusCircle,
  Bell,
  ArrowRight,
  TrendingUp,
  ShoppingBag,
  Settings,
  Sprout,
  ChevronRight,
} from 'lucide-react';

export function FarmerDashboard() {
  const { user } = useAuth();
  const { t, formatCurrency } = useLanguage();

  const { data: listings = [], isLoading: loadingListings } = useQuery<Product[]>({
    queryKey: ['my-listings'],
    queryFn: async () => (await api.get('/products/farmer/my-listings')).data.data,
  });

  const { data: rewards } = useQuery<Reward>({
    queryKey: ['my-rewards'],
    queryFn: async () => (await api.get('/rewards')).data.data,
  });

  const { data: transactions = [] } = useQuery<Transaction[]>({
    queryKey: ['my-transactions'],
    queryFn: async () => (await api.get('/transactions')).data.data,
  });

  const { data: notifData } = useQuery<{ notifications: AppNotification[]; unreadCount: number }>({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
  });

  const activeListings = listings.filter((p) => ['active', 'bidding'].includes(p.status));
  const totalBids = listings.reduce((acc, p) => acc + p.totalBids, 0);
  const highestBid = Math.max(0, ...listings.map((p) => p.currentHighestBid || 0));
  const totalEarnings = transactions
    .filter((t) => t.paymentStatus === 'paid')
    .reduce((acc, t) => acc + t.totalAmount, 0);

  if (loadingListings) return <Loading text={t('loading')} />;

  return (
    <>
          {/* Hero Frosted Banner */}
          <div className="bg-[#1B4332]/85 backdrop-blur-md border border-white/20 rounded-2xl p-6 sm:p-7 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold tracking-wider bg-white/15 text-[#D8F3DC] border border-white/20">
                FARMER PORTAL • ZERO LISTING FEES
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {t('welcomeBack')}, {user?.name}
              </h1>
              <p className="text-sm text-[#D8F3DC]/90 max-w-xl">
                Manage your crop listings, compare live buyer bids, track market prices, and redeem loyalty rewards.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/farmer/rewards">
                <Button variant="outline" className="bg-white text-[#1B4332] border-white hover:bg-green-50 shadow-sm">
                  <Gift className="w-4 h-4 text-green-700" />
                  {rewards?.availablePoints ?? 0} Points
                </Button>
              </Link>
              <Link to="/farmer/listings/new">
                <Button className="bg-emerald-500 hover:bg-emerald-400 text-green-950 font-bold shadow-md">
                  <PlusCircle className="w-4 h-4" />
                  List New Produce →
                </Button>
              </Link>
            </div>
          </div>

          {/* 4 Glassmorphic Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Link to="/farmer/listings/new" className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 hover:shadow-lg transition flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-green-100 text-green-700">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('activeListings')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{activeListings.length}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{listings.length} total listings</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </Link>

            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-green-100 text-green-700">
                  <Gavel className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('totalLiveBids')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{totalBids}</p>
                  <p className="text-xs text-emerald-700 font-semibold mt-0.5">Peak bid: ₹{highestBid}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>

            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-green-100 text-green-700">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('completedSales')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{transactions.length}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Settled: ₹{totalEarnings.toLocaleString('en-IN')}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>

            <Link to="/farmer/rewards" className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 hover:shadow-lg transition flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-green-100 text-green-700">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('rewardPoints')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{rewards?.availablePoints ?? 0}</p>
                  <p className="text-xs text-emerald-700 font-semibold mt-0.5">Tier: {(rewards?.tier || 'bronze').toUpperCase()}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </Link>
          </div>

          {/* 4 Quick Action Pills */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Link to="/farmer/listings/new" className="bg-white/92 backdrop-blur-md rounded-2xl px-4 py-3.5 shadow-sm border border-white/70 hover:shadow-md transition flex items-center gap-3">
              <div className="p-2 rounded-xl bg-green-100 text-green-700"><Sprout className="w-4 h-4" /></div>
              <span className="text-sm font-bold text-gray-800">{t('postHarvest')}</span>
            </Link>
            <Link to="/farmer/market" className="bg-white/92 backdrop-blur-md rounded-2xl px-4 py-3.5 shadow-sm border border-white/70 hover:shadow-md transition flex items-center gap-3">
              <div className="p-2 rounded-xl bg-green-100 text-green-700"><TrendingUp className="w-4 h-4" /></div>
              <span className="text-sm font-bold text-gray-800">{t('mandiPrices')}</span>
            </Link>
            <Link to="/farmer/equipment" className="bg-white/92 backdrop-blur-md rounded-2xl px-4 py-3.5 shadow-sm border border-white/70 hover:shadow-md transition flex items-center gap-3">
              <div className="p-2 rounded-xl bg-green-100 text-green-700"><ShoppingBag className="w-4 h-4" /></div>
              <span className="text-sm font-bold text-gray-800">{t('equipment')}</span>
            </Link>
            <Link to="/farmer/profile" className="bg-white/92 backdrop-blur-md rounded-2xl px-4 py-3.5 shadow-sm border border-white/70 hover:shadow-md transition flex items-center gap-3">
              <div className="p-2 rounded-xl bg-green-100 text-green-700"><Settings className="w-4 h-4" /></div>
              <span className="text-sm font-bold text-gray-800">{t('profileSettings')}</span>
            </Link>
          </div>

          {/* Main 2-Column Content */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white/90 backdrop-blur-md rounded-2xl p-5 sm:p-6 shadow-md border border-white/70 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                  <Sprout className="w-5 h-5 text-green-700" /> Your Produce Listings
                </h2>
                <Link to="/market" className="text-xs font-bold text-green-800 hover:underline">
                  Check Market Rates →
                </Link>
              </div>

              {listings.length === 0 ? (
                <EmptyState
                  title="No crop listings yet"
                  description="List your harvest for free and let verified buyers compete with live bids."
                  action={
                    <Link to="/farmer/listings/new">
                      <Button>Create First Listing</Button>
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {listings.map((p) => (
                    <div
                      key={p._id}
                      className="bg-white rounded-2xl p-4 border border-green-100 shadow-xs hover:border-green-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-[#D8F3DC] to-[#B7E4C7] flex items-center justify-center shrink-0 overflow-hidden">
                          {p.images && p.images.length > 0 ? (
                            <img src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                          ) : (
                            <Sprout className="w-7 h-7 text-[#1B4332]/70" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-bold text-gray-900">{p.title}</h3>
                            <Badge color={p.status === 'bid_accepted' ? 'blue' : p.status === 'bidding' ? 'amber' : 'green'}>
                              {p.status.replace('_', ' ').toUpperCase()}
                            </Badge>
                          </div>
                          <p className="text-xs text-gray-600">
                            {p.quantity} {p.quantityUnit} • Grade {p.qualityGrade} • {p.location}, {p.state}
                          </p>
                          <p className="text-xs text-gray-500">
                            Min: ₹{p.minimumPrice}/{p.quantityUnit} • Expected: ₹{p.expectedPrice}/{p.quantityUnit}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 pt-2 sm:pt-0 border-t sm:border-none border-gray-100">
                        <div className="sm:text-right">
                          <p className="text-[11px] text-gray-500 font-medium">{t('highestBid')}</p>
                          <p className="text-lg font-extrabold text-gray-900">
                            {p.currentHighestBid > 0 ? `₹${p.currentHighestBid}` : 'No bids'}
                          </p>
                          <p className="text-[11px] text-emerald-700 font-semibold">{p.totalBids} bids</p>
                        </div>
                        <Link to={`/farmer/listings/${p._id}`}>
                          <Button size="sm" className="bg-[#1B4332] hover:bg-[#2D6A4F]">
                            {t('compareBids')} →
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="bg-white/90 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 space-y-3">
                <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                  <Bell className="w-5 h-5 text-green-700" /> {t('recentNotifications')}
                </h2>
                {(!notifData?.notifications || notifData.notifications.length === 0) ? (
                  <p className="text-sm text-gray-500">No notifications yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {notifData.notifications.slice(0, 4).map((n) => (
                      <div key={n._id} className="bg-white rounded-xl p-3 border border-green-100 flex items-center justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <div className="p-2 rounded-lg bg-green-100 text-green-700 shrink-0">
                            <TrendingUp className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-gray-900">{n.title}</p>
                            <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">{n.message}</p>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white/90 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-extrabold text-gray-900 text-sm">{t('recentSalesSettlements')}</h3>
                  <Link to="/farmer/transactions" className="text-xs font-bold text-green-700 hover:underline">
                    {t('fullHistory')} →
                  </Link>
                </div>
                {transactions.length === 0 ? (
                  <p className="text-xs text-gray-500">Accept a bid on any listing to record your first direct sale.</p>
                ) : (
                  <div className="space-y-2">
                    {transactions.slice(0, 4).map((tx) => (
                      <div key={tx._id} className="bg-white rounded-xl p-3 text-xs flex justify-between items-center border border-green-100">
                        <div>
                          <p className="font-bold text-gray-900">{tx.productId?.title}</p>
                          <p className="text-gray-500">
                            {tx.orderId || tx._id.slice(-6)} · Buyer: {tx.buyerId?.name}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-extrabold text-green-800">₹{tx.totalAmount.toLocaleString('en-IN')}</p>
                          <Badge color={tx.paymentStatus === 'paid' ? 'green' : 'amber'}>{tx.paymentStatus}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
    </>
  );
}
