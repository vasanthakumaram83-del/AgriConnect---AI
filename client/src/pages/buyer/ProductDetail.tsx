import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../contexts/SocketContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Card, Badge, Button, Loading } from '../../components/ui/UI';
import { Product, Bid, FarmerProfile } from '../../types';
import toast from 'react-hot-toast';
import { ArrowLeft, Gavel, MapPin, Radio, ShieldCheck, Sprout } from 'lucide-react';

export function ProductDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { socket, joinProduct, leaveProduct } = useSocket();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ product: Product; farmerProfile: FarmerProfile | null; bids: Bid[] }>({
    queryKey: ['product-detail', id],
    queryFn: async () => (await api.get(`/products/${id}`)).data.data,
    enabled: Boolean(id),
  });

  const [amount, setAmount] = useState<string>('');
  const [quantity, setQuantity] = useState<string>('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (data?.product) {
      const suggested = data.product.currentHighestBid > 0
        ? data.product.currentHighestBid + 2
        : data.product.minimumPrice;
      setAmount((prev) => prev || String(suggested));
      setQuantity((prev) => prev || String(data.product.quantity));
    }
  }, [data]);

  useEffect(() => {
    if (!id) return;
    joinProduct(id);

    const onBidNew = () => {
      toast.success('Live Bid Update!', { icon: '📈' });
      queryClient.invalidateQueries({ queryKey: ['product-detail', id] });
    };
    const onClosed = () => {
      toast('Bidding closed for this listing', { icon: '🔒' });
      queryClient.invalidateQueries({ queryKey: ['product-detail', id] });
    };

    socket?.on('bid:new', onBidNew);
    socket?.on('listing:closed', onClosed);

    return () => {
      leaveProduct(id);
      socket?.off('bid:new', onBidNew);
      socket?.off('listing:closed', onClosed);
    };
  }, [id, socket, joinProduct, leaveProduct, queryClient]);

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.error('Please sign in as a Buyer to place a bid');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/bids', {
        productId: id,
        amount: Number(amount),
        quantity: Number(quantity),
        message,
      });
      toast.success(`Bid of ₹${amount} placed successfully!`);
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['product-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['my-bids'] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to place bid';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading || !data) return <Loading text={t('loading')} />;

  const { product, farmerProfile, bids } = data;
  const farmerName = typeof product.farmerId === 'object' ? product.farmerId.name : 'Verified Farmer';
  const isClosed = !['active', 'bidding'].includes(product.status);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/buyer/marketplace" className="inline-flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:underline">
        <ArrowLeft className="w-4 h-4" /> {t('marketplace')}
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card accent="blue" className="space-y-4">
            <div className="h-60 rounded-2xl bg-gradient-to-br from-[#D8F3DC] to-[#B7E4C7] flex items-center justify-center overflow-hidden">
              {product.images && product.images.length > 0 ? (
                <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover" />
              ) : (
                <Sprout className="w-16 h-16 text-[#1B4332]/60" />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge color="green">{product.category}</Badge>
              <Badge color="blue">Grade {product.qualityGrade}</Badge>
              <Badge color={isClosed ? 'red' : 'amber'}>{product.status.replace('_', ' ').toUpperCase()}</Badge>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900">{product.title}</h1>
            <p className="text-gray-600 text-sm">{product.description || 'Direct farm produce ready for wholesale and retail bidding.'}</p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-blue-50/60 border border-blue-100 p-3 rounded-xl">
                <p className="text-xs text-gray-500">Quantity</p>
                <p className="font-bold text-gray-900">{product.quantity} {product.quantityUnit}</p>
              </div>
              <div className="bg-blue-50/60 border border-blue-100 p-3 rounded-xl">
                <p className="text-xs text-gray-500">Min Acceptable</p>
                <p className="font-bold text-gray-900">₹{product.minimumPrice}/{product.quantityUnit}</p>
              </div>
              <div className="bg-blue-50/60 border border-blue-100 p-3 rounded-xl">
                <p className="text-xs text-gray-500">Expected Price</p>
                <p className="font-bold text-gray-900">₹{product.expectedPrice}/{product.quantityUnit}</p>
              </div>
              <div className="bg-blue-50/60 border border-blue-100 p-3 rounded-xl">
                <p className="text-xs text-gray-500">Harvest Date</p>
                <p className="font-bold text-gray-900">{new Date(product.harvestDate).toLocaleDateString('en-IN')}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <div>
                  <p className="font-bold text-gray-900">Farmer: {farmerName}</p>
                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {product.location}, {product.state} • {farmerProfile?.farmingExperience ?? 5} yrs exp
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">★ {farmerProfile?.rating ?? 4.8}</span>
            </div>
          </Card>

          <Card accent="blue" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <Radio className="w-4 h-4 text-emerald-600 animate-pulse" />
                Live Order Book / Bid History ({bids.length})
              </h2>
            </div>
            {bids.length === 0 ? (
              <p className="text-sm text-gray-500">No bids placed yet. Be the first buyer to set the market!</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {bids.map((b, i) => {
                  const buyerName = typeof b.buyerId === 'object' ? b.buyerId.name : 'Verified Buyer';
                  return (
                    <div key={b._id} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-gray-900">
                          {i === 0 ? '🏆 ' : ''}{buyerName}
                        </p>
                        <p className="text-xs text-gray-500">
                          {b.quantity} {product.quantityUnit} • {new Date(b.createdAt).toLocaleTimeString('en-IN')}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-extrabold text-blue-700">₹{b.amount}/{product.quantityUnit}</p>
                        <Badge color={b.status === 'accepted' ? 'green' : b.status === 'active' ? 'blue' : 'gray'}>
                          {b.status.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="bg-gradient-to-br from-blue-800 to-blue-600 text-white space-y-2 border-blue-700 shadow-lg">
            <p className="text-xs uppercase tracking-wider text-blue-100 font-bold flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 animate-pulse" /> Current Highest Bid
            </p>
            <p className="text-4xl font-extrabold">
              {product.currentHighestBid > 0 ? `₹${product.currentHighestBid}` : `₹${product.minimumPrice}`}
              <span className="text-base font-normal text-blue-100"> / {product.quantityUnit}</span>
            </p>
            <p className="text-xs text-blue-100">{product.totalBids} competing bids • Expires {new Date(product.expiresAt).toLocaleDateString('en-IN')}</p>
          </Card>

          <Card accent="blue" className="space-y-4 border-2">
            <h2 className="text-lg font-extrabold text-blue-900">Place Competitive Bid</h2>
            {isClosed ? (
              <p className="text-sm text-red-600 font-semibold">Bidding is closed for this listing.</p>
            ) : user?.role === 'farmer' ? (
              <p className="text-sm text-gray-600">Logged in as a Farmer. Switch to a Buyer account to place bids.</p>
            ) : (
              <form onSubmit={handlePlaceBid} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Your Bid (₹ per {product.quantityUnit})
                  </label>
                  <input
                    type="number"
                    required
                    min={product.currentHighestBid > 0 ? product.currentHighestBid + 1 : product.minimumPrice}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 font-bold text-lg text-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Must be {product.currentHighestBid > 0 ? `> ₹${product.currentHighestBid}` : `≥ ₹${product.minimumPrice}`}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Quantity ({product.quantityUnit})</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={product.quantity}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Note / Logistics Terms (Optional)</label>
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="e.g. Pickup within 24h"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>

                <div className="bg-blue-50 p-3 rounded-xl text-xs flex justify-between border border-blue-100">
                  <span className="text-blue-800 font-medium">Estimated Deal Value:</span>
                  <span className="font-extrabold text-blue-900">
                    ₹{((Number(amount) || 0) * (Number(quantity) || 0)).toLocaleString('en-IN')}
                  </span>
                </div>

                <Button type="submit" variant="blue" loading={submitting} className="w-full" size="lg">
                  <Gavel className="w-4 h-4" /> Submit Live Bid
                </Button>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
