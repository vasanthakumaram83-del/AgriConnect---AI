import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { api } from '../../config/api';
import { Button, Badge } from '../../components/ui/UI';
import toast from 'react-hot-toast';
import {
  ShoppingCart,
  User,
  Building2,
  Phone,
  Mail,
  MapPin,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export function BuyerRegister() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [maskedPhone, setMaskedPhone] = useState('');
  const [devHint, setDevHint] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [otpMode, setOtpMode] = useState<'' | 'development_mock' | 'demo' | 'production_provider'>('');
  const [otpError, setOtpError] = useState('');
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
    companyName: '',
    businessType: 'retailer',
    address: '',
    otp: '',
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRequestOtp = async () => {
    const cleaned = form.phone.replace(/[\s\-()]/g, '');
    if (cleaned.length < 10) {
      toast.error('Enter a valid 10-digit Indian mobile number');
      return;
    }

    setSendingOtp(true);
    setOtpError('');
    setAlreadyRegistered(false);
    setDevHint('');
    setDemoOtp('');
    setOtpMode('');

    try {
      const res = await api.post('/auth/request-otp', { phone: cleaned });
      const data = res.data.data;
      setOtpSent(true);
      setOtpVerified(false);
      setCooldown(data.cooldownSeconds || 30);
      setMaskedPhone(data.maskedPhone || cleaned);
      setOtpMode(data.mode || '');
      if (data.devHint) {
        setDevHint(data.devHint);
      }
      if (data.demoOtp) {
        setDemoOtp(data.demoOtp);
        setForm((prev) => ({ ...prev, otp: data.demoOtp }));
      }
      if (data.mode === 'production_provider') {
        toast.success(`OTP sent via SMS to ${data.maskedPhone || 'your mobile'}.`);
      } else if (data.mode === 'demo') {
        toast.success(`DEMO OTP generated: ${data.demoOtp} (No SMS sent)`);
      } else {
        toast.success(data.devHint || `OTP ready for ${data.maskedPhone || 'your mobile'}`);
      }
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const errData = (err as { response?: { data?: { error?: string; code?: string } } })?.response?.data;
      const code = errData?.code;
      let msg = errData?.error || 'Could not send OTP. Please try again.';
      if (code === 'SMS_NOT_CONFIGURED') {
        msg = 'SMS service is not configured. Set FAST2SMS_API_KEY in server/.env or switch to OTP_MODE=demo.';
      } else if (code === 'SMS_OTP_ID_MISSING') {
        msg = 'Fast2SMS Smart OTP Template ID (FAST2SMS_OTP_ID) is missing in server/.env.';
      } else if (code === 'OTP_HOURLY_LIMIT' || status === 429) {
        msg = errData?.error || 'Too many OTP requests. Please wait before trying again.';
      }
      if (status === 409) {
        setAlreadyRegistered(true);
      }
      setOtpSent(false);
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpSent) return toast.error('Please request an OTP first');
    if (!form.otp || form.otp.trim().length < 4) return toast.error('Enter the OTP received on your mobile');

    setVerifyingOtp(true);
    setOtpError('');
    try {
      await api.post('/auth/verify-otp', {
        phone: form.phone.replace(/[\s\-()]/g, ''),
        otp: form.otp.trim(),
      });
      setOtpVerified(true);
      toast.success('Mobile number verified!');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Invalid or expired OTP';
      setOtpError(msg);
      toast.error(msg);
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) {
      toast.error('Please verify your mobile number with OTP first');
      return;
    }
    if (form.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const { confirmPassword: _cp, ...payload } = form;
      await register({ ...payload, role: 'buyer' });
      toast.success('Buyer account created! Browse crops & start bidding.');
      navigate('/buyer/dashboard');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Registration failed';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-[85vh] py-12 px-4 flex items-center justify-center relative"
      style={{
        background:
          'linear-gradient(135deg, rgba(191,219,254,0.4) 0%, rgba(219,234,254,0.3) 50%, rgba(255,255,255,0.2) 100%), url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920&q=80") center/cover no-repeat',
      }}
    >
      <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px]" />
      <div className="relative z-10 w-full max-w-xl bg-white/95 backdrop-blur rounded-2xl shadow-xl border-2 border-blue-300 p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full bg-blue-100 border-2 border-blue-300 flex items-center justify-center text-blue-700 shrink-0">
              <ShoppingCart className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-blue-800">Buyer Registration</h1>
              <p className="text-sm text-blue-600 font-medium">Find the Best Agricultural Products</p>
            </div>
          </div>
          <Badge color="blue">VERIFIED BUYER</Badge>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Contact Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Company / Business Name</label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Indian Mobile Number</label>
              <div className="flex gap-1.5">
                <div className="relative flex-1">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-3.5" />
                  <input
                    required
                    type="tel"
                    placeholder="10-digit mobile"
                    value={form.phone}
                    onChange={(e) => {
                      setForm({ ...form, phone: e.target.value, otp: '' });
                      setOtpSent(false);
                      setOtpVerified(false);
                      setAlreadyRegistered(false);
                      setOtpError('');
                      setDemoOtp('');
                      setDevHint('');
                      setOtpMode('');
                    }}
                    className="w-full pl-9 pr-2.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                  />
                </div>
                <Button
                  type="button"
                  variant="blue"
                  size="sm"
                  loading={sendingOtp}
                  disabled={cooldown > 0 || sendingOtp}
                  onClick={handleRequestOtp}
                >
                  {cooldown > 0 ? `${cooldown}s` : otpSent ? 'Resend' : 'Send OTP'}
                </Button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Business Type</label>
              <select
                value={form.businessType}
                onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                <option value="retailer">Retailer</option>
                <option value="wholesaler">Wholesaler</option>
                <option value="distributor">Distributor</option>
                <option value="food_processor">Food Processing Company</option>
                <option value="agri_business">Agricultural Business</option>
                <option value="consumer">Direct Consumer</option>
              </select>
            </div>
          </div>

          {alreadyRegistered && (
            <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-sm text-amber-900 flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">This mobile number is already registered.</p>
                <p className="text-xs">Please sign in using your mobile number and password.</p>
                <Link to="/login" className="inline-block text-xs font-bold text-blue-700 underline">
                  Go to Sign In →
                </Link>
              </div>
            </div>
          )}

          {otpError && !alreadyRegistered && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{otpError}</span>
            </div>
          )}

          {otpSent && otpMode === 'production_provider' && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
              <span>
                OTP sent via SMS to <strong>{maskedPhone}</strong>. Valid for 5 minutes.
              </span>
            </div>
          )}

          {otpSent && otpMode === 'demo' && demoOtp && (
            <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-3.5 text-center space-y-1">
              <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                ⚡ DEMO OTP — No real SMS sent
              </p>
              <p className="text-2xl font-mono font-extrabold text-amber-950 tracking-[0.35em]">
                {demoOtp}
              </p>
              <p className="text-[11px] text-amber-700">
                Valid for 5 minutes. Click &quot;Verify OTP&quot; below.
              </p>
            </div>
          )}

          {otpSent && otpMode === 'development_mock' && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
              <span>
                {devHint || `Development Mode: Use OTP 123456 for ${maskedPhone}.`} Valid for 5 minutes.
              </span>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">6-Digit OTP</label>
            <div className="flex gap-2">
              <input
                required
                inputMode="numeric"
                maxLength={6}
                placeholder="Enter OTP received via SMS"
                value={form.otp}
                onChange={(e) => {
                  setForm({ ...form, otp: e.target.value });
                  setOtpVerified(false);
                }}
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400 tracking-widest font-semibold"
              />
              <Button
                type="button"
                variant="outline"
                loading={verifyingOtp}
                disabled={!otpSent || otpVerified}
                onClick={handleVerifyOtp}
              >
                {otpVerified ? 'Verified ✓' : 'Verify OTP'}
              </Button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Business Address</label>
            <div className="relative">
              <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Password (min 6 chars)</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Confirm Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-blue-200 focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
            </div>
          </div>

          <Button type="submit" variant="blue" loading={loading} className="w-full" size="lg">
            <ShoppingCart className="w-4 h-4" />
            Create Buyer Account
          </Button>
        </form>

        <div className="text-center text-xs text-gray-600 pt-2 border-t border-gray-100">
          Already have a buyer account?{' '}
          <Link to="/login" className="text-blue-700 font-bold hover:underline">
            Sign in to Buyer Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
