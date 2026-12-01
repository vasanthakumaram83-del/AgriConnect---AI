import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../config/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { Button, Card, PageBanner } from '../../components/ui/UI';
import { CROP_CATEGORIES, INDIAN_STATES } from '../../config/constants';
import toast from 'react-hot-toast';
import { Sprout } from 'lucide-react';

export function CreateListing() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<FileList | null>(null);
  const [form, setForm] = useState({
    title: 'Fresh Farm Grade A Tomatoes',
    category: 'Tomato',
    description: '',
    quantity: 500,
    quantityUnit: 'kg',
    qualityGrade: 'A',
    harvestDate: new Date().toISOString().split('T')[0],
    location: 'Sagara, Shivamogga',
    state: 'Karnataka',
    district: 'Shivamogga',
    expectedPrice: 42,
    minimumPrice: 32,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (Number(form.minimumPrice) > Number(form.expectedPrice)) {
      return toast.error('Minimum acceptable price cannot exceed expected price');
    }

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, String(v)));
      if (images) {
        Array.from(images).forEach((file) => fd.append('images', file));
      }

      const res = await api.post('/products', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      toast.success('Crop listing published! +25 Reward Points earned.');
      navigate(`/farmer/listings/${res.data.data._id}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to create listing';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="FREE CROP LISTING • +25 REWARD POINTS"
        title={t('createListing')}
        subtitle="Enter accurate crop details so verified buyers can compete with live real-time bids."
      />

      <Card accent="green" className="space-y-6 border-2">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Crop Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                {CROP_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Listing Title</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Quantity</label>
              <input
                type="number"
                required
                min={1}
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Unit</label>
              <select
                value={form.quantityUnit}
                onChange={(e) => setForm({ ...form, quantityUnit: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="kg">kg</option>
                <option value="quintal">quintal</option>
                <option value="ton">ton</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Quality Grade</label>
              <select
                value={form.qualityGrade}
                onChange={(e) => setForm({ ...form, qualityGrade: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="A">Grade A (Premium)</option>
                <option value="B">Grade B (Standard)</option>
                <option value="C">Grade C (Commercial)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Expected Price (₹ per {form.quantityUnit})</label>
              <input
                type="number"
                required
                min={1}
                value={form.expectedPrice}
                onChange={(e) => setForm({ ...form, expectedPrice: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Minimum Acceptable Price (₹ per {form.quantityUnit})</label>
              <input
                type="number"
                required
                min={1}
                value={form.minimumPrice}
                onChange={(e) => setForm({ ...form, minimumPrice: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">State</label>
              <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400">
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Location / Village</label>
              <input required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Harvest Date</label>
              <input type="date" required value={form.harvestDate} onChange={(e) => setForm({ ...form, harvestDate: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Product Description</label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe freshness, packaging, moisture, or organic practices..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Crop Photographs (up to 5 images, max 5MB each)</label>
            <input type="file" multiple accept="image/*" onChange={(e) => setImages(e.target.files)} className="text-sm" />
          </div>

          <Button type="submit" loading={loading} className="w-full" size="lg">
            <Sprout className="w-4 h-4" /> Publish Crop Listing
          </Button>
        </form>
      </Card>
    </div>
  );
}
