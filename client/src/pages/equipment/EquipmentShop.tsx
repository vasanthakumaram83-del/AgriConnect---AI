import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Card, Badge, Button, Loading, PageBanner } from '../../components/ui/UI';
import { Equipment, Reward } from '../../types';
import toast from 'react-hot-toast';
import { ShoppingBag, Search, Star, Gift, CheckCircle2, Trash2 } from 'lucide-react';

export function EquipmentShop() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Array<{ equipment: Equipment; quantity: number }>>([]);
  const [shippingAddress, setShippingAddress] = useState('Sagara, Shivamogga, Karnataka');
  const [useRewardPoints, setUseRewardPoints] = useState(0);
  const [ordering, setOrdering] = useState(false);

  const { data, isLoading } = useQuery<{ items: Equipment[] }>({
    queryKey: ['equipment', category, search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== 'all') params.set('category', category);
      if (search) params.set('search', search);
      return (await api.get(`/equipment?${params.toString()}`)).data.data;
    },
  });

  const { data: reward } = useQuery<Reward>({
    queryKey: ['my-rewards'],
    queryFn: async () => (await api.get('/rewards')).data.data,
    enabled: user?.role === 'farmer',
  });

  const { data: myOrders = [] } = useQuery<
    Array<{ _id: string; trackingNumber: string; finalAmount: number; rewardDiscount: number; status: string; createdAt: string }>
  >({
    queryKey: ['my-equipment-orders'],
    queryFn: async () => (await api.get('/equipment/orders/my-orders')).data.data,
    enabled: Boolean(user),
  });

  const addToCart = (eq: Equipment) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.equipment._id === eq._id);
      if (existing) {
        return prev.map((c) => (c.equipment._id === eq._id ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { equipment: eq, quantity: 1 }];
    });
    toast.success(`Added ${eq.name} to cart`);
  };

  const removeFromCart = (eqId: string) => {
    setCart((prev) => prev.filter((c) => c.equipment._id !== eqId));
  };

  const cartTotal = cart.reduce((acc, c) => acc + c.equipment.discountedPrice * c.quantity, 0);
  const maxUsable = Math.min(
    reward?.availablePoints || 0,
    cart.reduce((acc, c) => acc + c.equipment.maxRewardPointsUsable * c.quantity, 0),
    Math.floor(cartTotal * 0.5)
  );

  const handleCheckout = async () => {
    if (!user) return toast.error('Please sign in to place an equipment order');
    if (cart.length === 0) return;

    setOrdering(true);
    try {
      const res = await api.post('/equipment/orders', {
        items: cart.map((c) => ({ equipmentId: c.equipment._id, quantity: c.quantity })),
        shippingAddress,
        rewardPointsToUse: Math.min(useRewardPoints, maxUsable),
      });
      toast.success(`Order confirmed! Tracking: ${res.data.data.trackingNumber}`);
      setCart([]);
      setUseRewardPoints(0);
      queryClient.invalidateQueries({ queryKey: ['my-rewards'] });
      queryClient.invalidateQueries({ queryKey: ['my-equipment-orders'] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Order failed';
      toast.error(msg);
    } finally {
      setOrdering(false);
    }
  };

  if (isLoading) return <Loading text="Loading agricultural equipment marketplace..." />;

  const items = data?.items || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="FARM INPUTS & EQUIPMENT"
        title="Agricultural Equipment & Seeds Shop"
        subtitle="Tools, seeds, fertilizers, and irrigation kits—redeem farmer loyalty points for instant discounts."
        actions={
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tools, seeds..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/20 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-green-300"
            />
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {['all', 'sprayers', 'irrigation', 'seeds', 'fertilizers', 'tools', 'machinery'].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer transition ${
              category === cat ? 'bg-[#1B4332] text-white shadow-xs' : 'bg-white border border-gray-200 text-gray-700 hover:border-green-300'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {items.map((eq) => (
            <Card key={eq._id} accent="green" className="flex flex-col justify-between space-y-4 hover:shadow-md hover:border-green-300">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Badge color="green">{eq.category}</Badge>
                  <span className="text-xs font-bold text-amber-600 flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400" /> {eq.ratings}
                  </span>
                </div>
                {eq.isSponsoredOffer && (
                  <div className="text-[11px] font-bold text-[#1B4332] bg-[#D8F3DC] px-2.5 py-1 rounded-lg inline-block">
                    {eq.sponsorTag || 'Sponsored Demo Offer'}
                  </div>
                )}
                <h3 className="font-bold text-gray-900">{eq.name}</h3>
                <p className="text-xs text-gray-600 line-clamp-2">{eq.description}</p>
                <p className="text-[11px] text-gray-400">Vendor: {eq.seller}</p>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <span className="text-xs text-gray-400 line-through mr-2">₹{eq.price.toLocaleString('en-IN')}</span>
                  <span className="text-lg font-extrabold text-[#1B4332]">₹{eq.discountedPrice.toLocaleString('en-IN')}</span>
                  <p className="text-[10px] text-emerald-700 font-semibold">Use up to {eq.maxRewardPointsUsable} reward pts</p>
                </div>
                <Button size="sm" onClick={() => addToCart(eq)}>
                  Add to Cart
                </Button>
              </div>
            </Card>
          ))}
        </div>

        <div className="space-y-4">
          <Card accent="green" className="space-y-4 border-2">
            <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#1B4332]" /> Cart ({cart.length})
            </h2>
            {cart.length === 0 ? (
              <p className="text-sm text-gray-500">Add equipment or seeds to place an order.</p>
            ) : (
              <div className="space-y-3">
                {cart.map((c) => (
                  <div key={c.equipment._id} className="flex items-center justify-between text-sm bg-green-50/40 p-2.5 rounded-xl">
                    <span className="text-gray-700 font-medium">{c.equipment.name} × {c.quantity}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[#1B4332]">₹{(c.equipment.discountedPrice * c.quantity).toLocaleString('en-IN')}</span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(c.equipment._id)}
                        className="text-red-500 hover:text-red-700 cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {user?.role === 'farmer' && (
                  <div className="bg-[#D8F3DC]/50 border border-green-200 p-3 rounded-xl space-y-2">
                    <p className="text-xs font-bold text-[#1B4332] flex items-center gap-1">
                      <Gift className="w-3.5 h-3.5" /> Available Reward Points: {reward?.availablePoints ?? 0}
                    </p>
                    <input
                      type="number"
                      min={0}
                      max={maxUsable}
                      value={useRewardPoints}
                      onChange={(e) => setUseRewardPoints(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-lg border border-green-200 bg-white text-xs"
                      placeholder={`Redeem up to ${maxUsable} pts`}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Delivery Address</label>
                  <input
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
                  />
                </div>

                <div className="pt-2 border-t border-gray-100 flex justify-between font-bold text-base">
                  <span>Final Payable:</span>
                  <span className="text-[#1B4332]">₹{Math.max(0, cartTotal - Math.min(useRewardPoints, maxUsable)).toLocaleString('en-IN')}</span>
                </div>

                <Button className="w-full" loading={ordering} onClick={handleCheckout}>
                  Confirm Equipment Order
                </Button>
              </div>
            )}
          </Card>

          {myOrders.length > 0 && (
            <Card accent="green" className="space-y-3">
              <h3 className="font-bold text-gray-900 text-sm">Recent Equipment Orders</h3>
              {myOrders.slice(0, 4).map((o) => (
                <div key={o._id} className="text-xs p-2.5 bg-green-50/40 border border-green-100 rounded-xl flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-gray-900 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {o.trackingNumber}
                    </p>
                    <p className="text-gray-500">Saved ₹{o.rewardDiscount} with points</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">₹{o.finalAmount.toLocaleString('en-IN')}</p>
                    <Badge color="green">{o.status}</Badge>
                  </div>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
