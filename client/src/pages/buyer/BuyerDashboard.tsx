import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Badge, Button, Loading } from '../../components/ui/UI';
import { Bid, Transaction, Wallet, Product } from '../../types';
import {
  Wallet as WalletIcon,
  Gavel,
  CheckCircle2,
  ShoppingCart,
  ArrowRight,
  Sprout,
  Settings,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useState } from 'react';

export function BuyerDashboard() {
  const { user } = useAuth();
  const { t, formatCurrency } = useLanguage();
  const queryClient = useQueryClient();
  const [payingId, setPayingId] = useState<string | null>(null);

  const { data: wallet, isLoading: loadingWallet } = useQuery<Wallet>({
    queryKey: ['wallet'],
    queryFn: async () => (await api.get('/wallet')).data.data,
  });

  const { data: bids = [] } = useQuery<Bid[]>({
    queryKey: ['my-bids'],
    queryFn: async () => (await api.get('/bids/my-bids')).data.data,
  });

  const { data: transactions = [] } = useQuery<Transaction[]>({
    queryKey: ['my-transactions'],
    queryFn: async () => (await api.get('/transactions')).data.data,
  });

  const { data: recommendedData } = useQuery<{ products: Product[] }>({
    queryKey: ['recommended-crops'],
    queryFn: async () => (await api.get('/products?limit=4&sort=newest')).data.data,
  });

  const handlePayFromWallet = async (txId: string) => {
    setPayingId(txId);
    try {
      await api.post(`/transactions/${txId}/pay`);
      toast.success('Transaction settled from Buyer Wallet!');
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['my-transactions'] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Payment failed';
      toast.error(msg);
    } finally {
      setPayingId(null);
    }
  };

  const winningBids = bids.filter((b) => b.status === 'accepted');
  const activeBids = bids.filter((b) => b.status === 'active');

  if (loadingWallet) return <Loading text={t('loading')} />;

  return (
    <>
          {/* Hero Frosted Banner */}
          <div className="bg-blue-900/85 backdrop-blur-md border border-white/20 rounded-2xl p-6 sm:p-7 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold tracking-wider bg-white/15 text-blue-100 border border-white/20">
                BUYER TRADING PORTAL • VERIFIED SOURCING
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {t('welcomeBack')}, {user?.name}
              </h1>
              <p className="text-sm text-blue-100/90 max-w-xl">
                Track live bids, manage your Razorpay-protected prepaid wallet, and settle accepted produce orders.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/buyer/wallet">
                <Button variant="outline" className="bg-white text-blue-900 border-white hover:bg-blue-50 shadow-sm">
                  <WalletIcon className="w-4 h-4 text-blue-600" />
                  {formatCurrency(wallet?.balance ?? 0)}
                </Button>
              </Link>
              <Link to="/buyer/marketplace">
                <Button className="bg-blue-500 hover:bg-blue-400 text-white font-bold shadow-md">
                  <ShoppingCart className="w-4 h-4" /> {t('marketplace')} →
                </Button>
              </Link>
            </div>
          </div>

          {/* 4 Glassmorphic Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <Link to="/buyer/wallet" className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 hover:shadow-lg transition flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700">
                  <WalletIcon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('walletBalance')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{formatCurrency(wallet?.balance ?? 0)}</p>
                  <p className="text-xs text-blue-700 font-semibold mt-0.5">Razorpay Protected</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </Link>

            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700">
                  <Gavel className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Leading Bids</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{activeBids.length}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{bids.length} total bids placed</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>

            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">Accepted Wins</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{winningBids.length}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Direct farmer deals</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>

            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-blue-100 text-blue-700">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('transactions')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{transactions.length}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Verified settlements</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>
          </div>

          {/* 4 Quick Action Pills */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Link to="/buyer/marketplace" className="bg-white/92 backdrop-blur-md rounded-2xl px-4 py-3.5 shadow-sm border border-white/70 hover:shadow-md transition flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-100 text-blue-700"><ShoppingCart className="w-4 h-4" /></div>
              <span className="text-sm font-bold text-gray-800">{t('liveMarketplace')}</span>
            </Link>
            <Link to="/buyer/wallet" className="bg-white/92 backdrop-blur-md rounded-2xl px-4 py-3.5 shadow-sm border border-white/70 hover:shadow-md transition flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-100 text-blue-700"><WalletIcon className="w-4 h-4" /></div>
              <span className="text-sm font-bold text-gray-800">{t('prepaidWallet')}</span>
            </Link>
            <Link to="/buyer/market" className="bg-white/92 backdrop-blur-md rounded-2xl px-4 py-3.5 shadow-sm border border-white/70 hover:shadow-md transition flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-100 text-blue-700"><TrendingUp className="w-4 h-4" /></div>
              <span className="text-sm font-bold text-gray-800">{t('mandiPrices')}</span>
            </Link>
            <Link to="/buyer/profile" className="bg-white/92 backdrop-blur-md rounded-2xl px-4 py-3.5 shadow-sm border border-white/70 hover:shadow-md transition flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-100 text-blue-700"><Settings className="w-4 h-4" /></div>
              <span className="text-sm font-bold text-gray-800">{t('profileSettings')}</span>
            </Link>
          </div>

          {/* Main 2-Column Content */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-5 sm:p-6 shadow-md border border-white/70 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                  <Gavel className="w-5 h-5 text-blue-700" /> My Recent Bids
                </h2>
                <Link to="/buyer/marketplace" className="text-xs font-bold text-blue-700 hover:underline">
                  Find More Crops →
                </Link>
              </div>
              {bids.length === 0 ? (
                <p className="text-sm text-gray-500">You haven&apos;t placed any bids yet. Visit the marketplace to start bidding!</p>
              ) : (
                <div className="space-y-3">
                  {bids.slice(0, 6).map((b) => {
                    const prod = typeof b.productId === 'object' ? b.productId : null;
                    return (
                      <div key={b._id} className="bg-white p-3.5 rounded-xl border border-blue-100 flex items-center justify-between">
                        <div>
                          <p className="font-bold text-sm text-gray-900">{prod?.title || 'Agricultural Listing'}</p>
                          <p className="text-xs text-gray-500">
                            Your Bid: ₹{b.amount}/{prod?.quantityUnit || 'kg'} • Qty: {b.quantity}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge color={b.status === 'accepted' ? 'green' : b.status === 'active' ? 'blue' : b.status === 'outbid' ? 'amber' : 'red'}>
                            {b.status.toUpperCase()}
                          </Badge>
                          {prod && (
                            <Link to={`/buyer/marketplace/${prod._id}`}>
                              <Button size="sm" variant="blue">View</Button>
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-5 sm:p-6 shadow-md border border-white/70 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-gray-900">{t('acceptedOrdersSettlements')}</h2>
                <Link to="/buyer/transactions" className="text-xs font-bold text-blue-700 hover:underline">
                  {t('fullHistory')} →
                </Link>
              </div>
              {transactions.length === 0 ? (
                <p className="text-sm text-gray-500">No accepted transactions yet.</p>
              ) : (
                <div className="space-y-3">
                  {transactions.slice(0, 5).map((tx) => (
                    <div key={tx._id} className="bg-white p-3.5 rounded-xl border border-blue-100 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm text-gray-900">
                          {tx.productId?.title} <span className="text-[11px] font-normal text-gray-400">({tx.orderId || tx._id.slice(-6)})</span>
                        </p>
                        <p className="text-xs text-gray-500">
                          Farmer: {tx.farmerId?.name} • {tx.quantity} {tx.productId?.quantityUnit} @ ₹{tx.agreedPrice}
                        </p>
                        <p className="text-sm font-extrabold text-blue-700 mt-1">Total: ₹{tx.totalAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {tx.paymentStatus === 'paid' ? (
                          <Badge color="green">{(tx.orderStatus || 'PAID').replace(/_/g, ' ').toUpperCase()}</Badge>
                        ) : (
                          <Button size="sm" variant="blue" loading={payingId === tx._id} onClick={() => handlePayFromWallet(tx._id)}>
                            {t('payNow')}
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Fresh Available Crops Strip */}
          <div className="bg-white/90 backdrop-blur-md rounded-2xl p-5 sm:p-6 shadow-md border border-white/70 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <Sprout className="w-5 h-5 text-blue-700" /> Fresh Available Crops
              </h2>
              <Link to="/buyer/marketplace" className="text-xs font-bold text-blue-700 hover:underline">
                View All →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(recommendedData?.products || []).slice(0, 4).map((p) => (
                <Link
                  key={p._id}
                  to={`/buyer/marketplace/${p._id}`}
                  className="bg-white p-3.5 rounded-xl border border-blue-100 hover:border-blue-300 transition flex items-center justify-between"
                >
                  <div>
                    <p className="font-bold text-sm text-gray-900 line-clamp-1">{p.title}</p>
                    <p className="text-xs text-gray-500">{p.quantity} {p.quantityUnit} • {p.location}</p>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <p className="text-sm font-extrabold text-blue-700">
                      ₹{p.currentHighestBid > 0 ? p.currentHighestBid : p.minimumPrice}
                    </p>
                    <p className="text-[11px] text-gray-500">{p.totalBids} bids</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
    </>
  );
}
