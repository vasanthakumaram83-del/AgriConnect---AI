import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { Card, Badge, Button, Loading, PageBanner } from '../../components/ui/UI';
import { Equipment } from '../../types';
import toast from 'react-hot-toast';
import { PlusCircle, Trash2, Package, CheckCircle2, XCircle, Wrench } from 'lucide-react';

const EQUIPMENT_CATEGORIES = [
  'tools',
  'seeds',
  'fertilizers',
  'irrigation',
  'sprayers',
  'harvesting',
  'machinery',
  'other',
] as const;

export function AdminEquipmentManage() {
  const { t, formatCurrency } = useLanguage();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    name: '',
    category: 'tools',
    brand: '',
    seller: 'AgriConnect Direct',
    price: '',
    discountedPrice: '',
    stockQuantity: '50',
    maxRewardPointsUsable: '200',
    isSponsoredOffer: false,
    sponsorTag: '',
    description: '',
    imageUrl: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery<{ items: Equipment[] }>({
    queryKey: ['admin-equipment-inventory'],
    queryFn: async () => (await api.get('/equipment?includeOutOfStock=true&limit=50')).data.data,
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.brand.trim() || !form.price) {
      return toast.error('Please fill in required equipment fields');
    }
    setSubmitting(true);
    try {
      await api.post('/equipment', {
        name: form.name.trim(),
        category: form.category,
        brand: form.brand.trim(),
        seller: form.seller.trim() || 'AgriConnect Direct',
        price: Number(form.price),
        discountedPrice: Number(form.discountedPrice || form.price),
        stockQuantity: Number(form.stockQuantity || 50),
        maxRewardPointsUsable: Number(form.maxRewardPointsUsable || 200),
        isSponsoredOffer: form.isSponsoredOffer,
        sponsorTag: form.sponsorTag.trim() || undefined,
        description: form.description.trim() || `${form.brand} ${form.name}`,
        images: form.imageUrl.trim() ? [form.imageUrl.trim()] : [],
      });
      toast.success('Equipment added to catalog!');
      setForm({
        name: '',
        category: 'tools',
        brand: '',
        seller: 'AgriConnect Direct',
        price: '',
        discountedPrice: '',
        stockQuantity: '50',
        maxRewardPointsUsable: '200',
        isSponsoredOffer: false,
        sponsorTag: '',
        description: '',
        imageUrl: '',
      });
      queryClient.invalidateQueries({ queryKey: ['admin-equipment-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to add equipment';
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStock = async (eq: Equipment) => {
    try {
      await api.patch(`/equipment/${eq._id}`, { inStock: !eq.inStock });
      toast.success(`Marked ${eq.name} as ${!eq.inStock ? 'In Stock' : 'Out of Stock'}`);
      queryClient.invalidateQueries({ queryKey: ['admin-equipment-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
    } catch {
      toast.error('Failed to update stock status');
    }
  };

  const handleDelete = async (eq: Equipment) => {
    try {
      await api.delete(`/equipment/${eq._id}`);
      toast.success(`Removed ${eq.name}`);
      queryClient.invalidateQueries({ queryKey: ['admin-equipment-inventory'] });
      queryClient.invalidateQueries({ queryKey: ['equipment'] });
    } catch {
      toast.error('Failed to remove equipment');
    }
  };

  if (isLoading) return <Loading text={t('loading')} />;
  const items = data?.items || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="purple"
        badge="ADMIN CATALOG & SPONSORED OFFERS"
        title="Add & Manage Agricultural Equipment"
        subtitle="Add new farming tools, seeds, fertilizers, and machinery to the farmer equipment catalog."
      />

      {/* Add Equipment Form */}
      <Card accent="purple" className="border-2 space-y-4">
        <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
          <PlusCircle className="w-5 h-5 text-purple-700" /> Add New Equipment Item
        </h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Equipment Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Battery Knapsack Sprayer 16L"
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm capitalize focus:outline-none focus:ring-2 focus:ring-purple-400"
              >
                {EQUIPMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Brand *</label>
              <input
                required
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. KisanKraft"
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Seller / Partner *</label>
              <input
                required
                value={form.seller}
                onChange={(e) => setForm({ ...form, seller: e.target.value })}
                placeholder="e.g. AgriConnect Direct"
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">MRP Price (₹) *</label>
              <input
                type="number"
                min="1"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="e.g. 4500"
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Discounted Price (₹)</label>
              <input
                type="number"
                min="1"
                value={form.discountedPrice}
                onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })}
                placeholder="e.g. 3800"
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Stock Quantity</label>
              <input
                type="number"
                min="0"
                value={form.stockQuantity}
                onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Max Reward Points Usable</label>
              <input
                type="number"
                min="0"
                value={form.maxRewardPointsUsable}
                onChange={(e) => setForm({ ...form, maxRewardPointsUsable: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Description *</label>
              <input
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief technical specs and agricultural benefits..."
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Image URL (optional)</label>
              <input
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-purple-200 text-sm focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isSponsoredOffer}
                  onChange={(e) => setForm({ ...form, isSponsoredOffer: e.target.checked })}
                  className="rounded border-purple-300 text-purple-600 focus:ring-purple-500"
                />
                Company-Sponsored Offer
              </label>
              {form.isSponsoredOffer && (
                <input
                  value={form.sponsorTag}
                  onChange={(e) => setForm({ ...form, sponsorTag: e.target.value })}
                  placeholder="Sponsor Tag (e.g. Govt Subsidy / IFFCO Offer)"
                  className="px-3 py-1.5 rounded-xl border border-purple-200 text-xs"
                />
              )}
            </div>
            <Button type="submit" variant="purple" loading={submitting}>
              <PlusCircle className="w-4 h-4" /> Add Equipment to Catalog
            </Button>
          </div>
        </form>
      </Card>

      {/* Existing Inventory List */}
      <Card accent="purple" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
            <Wrench className="w-5 h-5 text-purple-700" /> Equipment Inventory ({items.length})
          </h2>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-gray-500">No equipment items in catalog yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-purple-100 text-xs uppercase text-gray-500">
                  <th className="py-2.5 pr-3">Item</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Price</th>
                  <th className="py-2.5 px-3">Reward Cap</th>
                  <th className="py-2.5 px-3">Stock</th>
                  <th className="py-2.5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((eq) => (
                  <tr key={eq._id} className="hover:bg-purple-50/30">
                    <td className="py-3 pr-3">
                      <div className="flex items-center gap-2.5">
                        <div className="p-2 rounded-lg bg-purple-100 text-purple-700 shrink-0">
                          <Package className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{eq.name}</p>
                          <p className="text-xs text-gray-500">{eq.brand} • {eq.seller}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 capitalize">
                      <Badge color="purple">{eq.category}</Badge>
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-gray-900">{formatCurrency(eq.discountedPrice)}</span>
                      {eq.price > eq.discountedPrice && (
                        <span className="text-xs text-gray-400 line-through ml-1.5">{formatCurrency(eq.price)}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-emerald-700">
                      Up to {eq.maxRewardPointsUsable} pts
                    </td>
                    <td className="py-3 px-3">
                      <Badge color={eq.inStock ? 'green' : 'red'}>
                        {eq.inStock ? `In Stock (${eq.stockQuantity})` : 'Out of Stock'}
                      </Badge>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleToggleStock(eq)}
                        >
                          {eq.inStock ? <XCircle className="w-3.5 h-3.5 text-amber-600" /> : <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />}
                          {eq.inStock ? 'Disable' : 'Enable'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDelete(eq)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
