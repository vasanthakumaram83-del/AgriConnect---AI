import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { api } from '../../config/api';
import { Card, Button, Badge, PageBanner, RoleTheme } from '../../components/ui/UI';
import { CROP_CATEGORIES, INDIAN_STATES, LANGUAGES_22 } from '../../config/constants';
import toast from 'react-hot-toast';
import { User, Phone, Mail, Globe, ShieldCheck, Save, MapPin, Sprout, ArrowRight, CheckCircle2 } from 'lucide-react';

interface FarmerProfileData {
  state?: string;
  district?: string;
  village?: string;
  landSize?: number;
  farmingExperience?: number;
  primaryCrops?: string[];
  profileComplete?: boolean;
}

export function ProfileSettings() {
  const { user, refreshUser } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const isOnboarding = searchParams.get('onboarding') === '1';

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [selectedLang, setSelectedLang] = useState(user?.language || language);

  // Farmer-specific Location & Farming Details
  const [state, setState] = useState('Karnataka');
  const [district, setDistrict] = useState('Shivamogga');
  const [village, setVillage] = useState('');
  const [landSize, setLandSize] = useState<string>('2');
  const [farmingExperience, setFarmingExperience] = useState<string>('5');
  const [primaryCrops, setPrimaryCrops] = useState<string[]>(['Tomato']);
  const [saving, setSaving] = useState(false);

  const { data: meData, refetch: refetchMe } = useQuery<{ profile: FarmerProfileData | null }>({
    queryKey: ['auth-me-profile'],
    queryFn: async () => (await api.get('/auth/me')).data.data,
    enabled: Boolean(user),
  });

  useEffect(() => {
    if (meData?.profile && user?.role === 'farmer') {
      const p = meData.profile;
      if (p.state) setState(p.state);
      if (p.district) setDistrict(p.district);
      if (p.village !== undefined) setVillage(p.village || '');
      if (p.landSize !== undefined) setLandSize(String(p.landSize));
      if (p.farmingExperience !== undefined) setFarmingExperience(String(p.farmingExperience));
      if (Array.isArray(p.primaryCrops) && p.primaryCrops.length > 0) setPrimaryCrops(p.primaryCrops);
    }
  }, [meData, user?.role]);

  const theme: RoleTheme =
    user?.role === 'buyer' ? 'blue' : user?.role === 'admin' ? 'purple' : 'green';

  const toggleCrop = (crop: string) => {
    setPrimaryCrops((prev) =>
      prev.includes(crop) ? prev.filter((c) => c !== crop) : [...prev, crop]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        email: email.trim() || undefined,
        language: selectedLang,
      };
      if (user?.role === 'farmer') {
        payload.state = state;
        payload.district = district.trim();
        payload.village = village.trim();
        payload.landSize = Number(landSize) || 1;
        payload.farmingExperience = Number(farmingExperience) || 0;
        payload.primaryCrops = primaryCrops;
      }

      await api.put('/auth/profile', payload);
      if (selectedLang !== language) {
        setLanguage(selectedLang);
        await api.patch('/auth/language', { language: selectedLang });
      }
      await Promise.all([refreshUser(), refetchMe()]);
      toast.success('Profile, location, farming details & preferred language saved!');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Update failed';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme={theme}
        badge={`${(user?.role || 'user').toUpperCase()} ACCOUNT SETTINGS`}
        title={t('profileSettings')}
        subtitle="Manage your personal information, farm location, farming details, and preferred language."
        actions={
          user?.role === 'farmer' ? (
            <Link to="/farmer/dashboard">
              <Button className="bg-white text-green-900 hover:bg-green-50 font-bold">
                {t('dashboard')} <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          ) : undefined
        }
      />

      {isOnboarding && user?.role === 'farmer' && (
        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-extrabold text-emerald-900">
                Complete Your Farmer Profile (+100 Bonus Reward Points)
              </p>
              <p className="text-xs text-emerald-700 mt-0.5">
                Please confirm your Location, Farming Details, and Preferred Language below, then save to unlock your full farmer portal.
              </p>
            </div>
          </div>
          <Link to="/farmer/dashboard" className="text-xs font-bold text-emerald-800 hover:underline shrink-0">
            Skip to Dashboard →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card accent={theme} className="space-y-4 text-center h-fit">
          <div
            className={`w-20 h-20 mx-auto rounded-full flex items-center justify-center text-3xl font-extrabold ${
              theme === 'blue'
                ? 'bg-blue-100 text-blue-700'
                : theme === 'purple'
                ? 'bg-purple-100 text-purple-700'
                : 'bg-green-100 text-green-700'
            }`}
          >
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-gray-900">{user?.name}</h2>
            <p className="text-xs text-gray-500 capitalize">{user?.role} Account</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge color={user?.isPhoneVerified ? 'green' : 'amber'}>
              {user?.isPhoneVerified ? 'Phone Verified' : 'OTP Pending'}
            </Badge>
            <Badge color={theme}>
              {user?.isVerified ? 'Verified' : 'Standard'}
            </Badge>
            {user?.role === 'farmer' && meData?.profile?.profileComplete && (
              <Badge color="green">Profile Complete</Badge>
            )}
          </div>
          <div className="pt-3 border-t border-gray-100 text-xs text-gray-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" /> JWT Session Protected
          </div>
        </Card>

        <Card accent={theme} className="md:col-span-2 space-y-5 border-2">
          <h3 className="text-lg font-extrabold text-gray-900">Account &amp; Profile Details</h3>
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#40916C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mobile Number (Login ID)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    disabled
                    value={user?.phone || ''}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-gray-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Optional email address"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#40916C]"
                />
              </div>
            </div>

            {user?.role === 'farmer' && (
              <>
                {/* 1. Location Details */}
                <div className="pt-3 border-t border-gray-100 space-y-3">
                  <h4 className="text-sm font-extrabold text-green-800 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" /> 1. Farm Location Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">State</label>
                      <select
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#40916C]"
                      >
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">District</label>
                      <input
                        required
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        placeholder="e.g. Shivamogga"
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#40916C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Village / Town</label>
                      <input
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        placeholder="e.g. Sagara"
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#40916C]"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Farming Details */}
                <div className="pt-3 border-t border-gray-100 space-y-3">
                  <h4 className="text-sm font-extrabold text-green-800 flex items-center gap-1.5">
                    <Sprout className="w-4 h-4" /> 2. Farming Details
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Farm Land Area (Acres)</label>
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={landSize}
                        onChange={(e) => setLandSize(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#40916C]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Farming Experience (Years)</label>
                      <input
                        type="number"
                        min="0"
                        value={farmingExperience}
                        onChange={(e) => setFarmingExperience(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#40916C]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Primary Crops Grown</label>
                    <div className="flex flex-wrap gap-2">
                      {CROP_CATEGORIES.slice(0, 10).map((crop) => {
                        const active = primaryCrops.includes(crop);
                        return (
                          <button
                            key={crop}
                            type="button"
                            onClick={() => toggleCrop(crop)}
                            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                              active
                                ? 'bg-green-700 text-white border-green-700'
                                : 'bg-white text-gray-700 border-gray-200 hover:border-green-400'
                            }`}
                          >
                            {crop}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* 3. Preferred Language */}
            <div className="pt-3 border-t border-gray-100">
              <label className="block text-sm font-semibold text-gray-700 mb-1 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-[#1B4332]" /> {user?.role === 'farmer' ? '3. Preferred Language (22 Indian Languages)' : 'Preferred Language'}
              </label>
              <select
                value={selectedLang}
                onChange={(e) => setSelectedLang(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#40916C]"
              >
                {LANGUAGES_22.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} — {l.name}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit" variant={theme === 'green' ? 'primary' : theme} loading={saving} size="lg">
              <Save className="w-4 h-4" /> {t('save')}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
