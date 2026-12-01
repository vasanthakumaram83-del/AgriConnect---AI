import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { api } from '../../config/api';
import toast from 'react-hot-toast';
import {
  Eye,
  EyeOff,
  Phone,
  Lock,
  Sprout,
  ShoppingCart,
  Settings,
  Smartphone,
  User,
  Shield,
  TrendingUp,
  Handshake,
  ShieldCheck,
  Globe,
  Leaf,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Reusable tiny components scoped to this page                      */
/* ------------------------------------------------------------------ */

function PasswordInput({
  value,
  onChange,
  borderColor,
  focusRing,
}: {
  value: string;
  onChange: (v: string) => void;
  borderColor: string;
  focusRing: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
      <input
        type={show ? 'text' : 'password'}
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Password"
        className={`w-full pl-10 pr-10 py-3 rounded-xl border ${borderColor} bg-white focus:outline-none focus:ring-2 ${focusRing} text-sm`}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-3.5 top-3.5 text-gray-400 hover:text-gray-600"
        tabIndex={-1}
      >
        {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Login Page                                                    */
/* ------------------------------------------------------------------ */

export function Login() {
  const { login, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  /* Farmer state */
  const [farmerPhone, setFarmerPhone] = useState('');
  const [farmerPassword, setFarmerPassword] = useState('');
  const [farmerLoading, setFarmerLoading] = useState(false);

  /* Buyer state */
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerPassword, setBuyerPassword] = useState('');
  const [buyerLoading, setBuyerLoading] = useState(false);

  /* Admin state */
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);

  /* OTP verification modal state */
  const [otpModalRole, setOtpModalRole] = useState<'farmer' | 'buyer' | null>(null);
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpBusy, setOtpBusy] = useState(false);

  /* Generic handler */
  const handleLogin = async (
    identifier: string,
    password: string,
    setLoading: (v: boolean) => void,
    expectedRole?: string,
  ) => {
    if (!identifier.trim() || !password) {
      toast.error('Please fill in all fields');
      return;
    }
    setLoading(true);
    try {
      const user = await login(identifier.trim(), password);
      if (expectedRole && user.role !== expectedRole) {
        logout();
        toast.error(`This account is registered as a ${user.role}, not a ${expectedRole}. Please use the ${user.role} panel.`);
        setLoading(false);
        return;
      }
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'farmer') navigate('/farmer/dashboard');
      else if (user.role === 'buyer') navigate('/buyer/dashboard');
      else navigate('/admin/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data
          ?.error || 'Login failed. Please check your credentials.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const openOtpModal = (role: 'farmer' | 'buyer', initialPhone: string) => {
    setOtpModalRole(role);
    setOtpPhone(initialPhone);
    setOtpCode('');
    setOtpSent(false);
  };

  const handleRequestOtp = async () => {
    if (!otpPhone.trim() || otpPhone.trim().length < 10) {
      toast.error('Enter a valid 10-digit mobile number');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await api.post('/auth/request-otp', { phone: otpPhone.trim() });
      setOtpSent(true);
      const mockHint = res.data?.data?.mockOtp ? ` (Dev OTP: ${res.data.data.mockOtp})` : '';
      toast.success(`OTP sent to ${otpPhone.trim()}${mockHint}`);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to send OTP';
      toast.error(msg);
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpCode.trim()) {
      toast.error('Enter the OTP code');
      return;
    }
    setOtpBusy(true);
    try {
      const res = await api.post('/auth/verify-otp', { phone: otpPhone.trim(), otp: otpCode.trim() });
      if (res.data?.data?.verified) {
        toast.success('Mobile number verified! Enter your password to complete sign in.');
        if (otpModalRole === 'farmer') setFarmerPhone(otpPhone.trim());
        else if (otpModalRole === 'buyer') setBuyerPhone(otpPhone.trim());
        setOtpModalRole(null);
      } else {
        toast.error('Invalid OTP code');
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'OTP verification failed';
      toast.error(msg);
    } finally {
      setOtpBusy(false);
    }
  };

  const handleForgotPassword = (roleLabel: string) => {
    toast('Use your registered mobile OTP or contact AgriConnect AI support to reset your ' + roleLabel + ' password.', {
      icon: '🔑',
    });
  };

  /* Demo fill helpers */
  const fillFarmerDemo = () => {
    setFarmerPhone('9999900001');
    setFarmerPassword('Farmer@123');
  };
  const fillBuyerDemo = () => {
    setBuyerPhone('9999800001');
    setBuyerPassword('Buyer@123');
  };
  const fillAdminDemo = () => {
    setAdminEmail('admin@agriconnect.com');
    setAdminPassword('Admin@123');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* ========== BACKGROUND ========== */}
      <div
        className="flex-1 flex flex-col relative"
        style={{
          background:
            'linear-gradient(135deg, rgba(183,228,199,0.35) 0%, rgba(216,243,220,0.25) 40%, rgba(255,255,255,0.1) 100%), url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920&q=80") center/cover no-repeat',
        }}
      >
        {/* Overlay for readability */}
        <div className="absolute inset-0 bg-white/30 backdrop-blur-[2px]" />

        <div className="relative z-10 flex-1 flex flex-col">
          {/* ========== HEADER ========== */}
          <header className="text-center pt-8 pb-4 px-4">
            {/* Logo */}
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="p-2.5 bg-[#1B4332] rounded-xl shadow-md">
                <Sprout className="w-7 h-7 text-white" />
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-[#1B4332]">
                AgriConnect{' '}
                <span className="text-[#40916C]">AI</span>
              </h1>
            </div>
            <p className="text-[#2D6A4F] font-semibold text-base md:text-lg">
              Direct Farmer-to-Market Trading Portal
            </p>
            <p className="text-[#40916C] italic text-sm mt-1 font-medium">
              &ldquo;Empowering Farmers. Connecting Markets. Creating Better Prices.&rdquo;
            </p>
          </header>

          {/* ========== THREE PANELS ========== */}
          <main className="flex-1 flex items-start justify-center px-4 pb-8 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl">
              {/* ---- FARMER LOGIN ---- */}
              <div className="bg-white/95 backdrop-blur rounded-2xl shadow-lg border-2 border-green-300 overflow-hidden">
                {/* Card header */}
                <div className="flex items-center gap-4 px-6 pt-6 pb-3">
                  <div className="flex-shrink-0 w-16 h-16 rounded-full bg-green-100 flex items-center justify-center border-2 border-green-300">
                    <Sprout className="w-8 h-8 text-green-700" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-green-800">{t('farmerLogin')}</h2>
                    <p className="text-sm text-green-600">{t('sellProduceDirectly')}</p>
                  </div>
                </div>

                {/* Form */}
                <form
                  className="px-6 pb-2 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleLogin(farmerPhone, farmerPassword, setFarmerLoading, 'farmer');
                  }}
                >
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="tel"
                      required
                      value={farmerPhone}
                      onChange={(e) => setFarmerPhone(e.target.value)}
                      placeholder="Mobile Number"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-green-200 bg-white focus:outline-none focus:ring-2 focus:ring-green-400 text-sm"
                    />
                  </div>
                  <PasswordInput
                    value={farmerPassword}
                    onChange={setFarmerPassword}
                    borderColor="border-green-200"
                    focusRing="focus:ring-green-400"
                  />
                  <button
                    type="submit"
                    disabled={farmerLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-green-700 hover:bg-green-800 text-white font-bold text-sm transition disabled:opacity-50 cursor-pointer shadow-md"
                  >
                    {farmerLoading ? (
                      <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <Sprout className="w-4 h-4" />
                    )}
                    Login
                  </button>
                </form>

                {/* Divider */}
                <div className="flex items-center px-6 py-1">
                  <div className="flex-1 border-t border-gray-200" />
                  <span className="mx-3 text-xs text-gray-400 font-medium">OR</span>
                  <div className="flex-1 border-t border-gray-200" />
                </div>

                {/* OTP button */}
                <div className="px-6 pb-2">
                  <button
                    type="button"
                    onClick={() => openOtpModal('farmer', farmerPhone)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-green-300 text-green-700 font-semibold text-sm hover:bg-green-50 transition cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    Login with Mobile OTP
                    <span className="ml-1 px-1.5 py-0.5 bg-green-100 text-green-800 text-[10px] font-bold rounded">
                      Free
                    </span>
                  </button>
                </div>

                {/* Links */}
                <div className="flex items-center justify-center gap-4 text-xs px-6 pb-3">
                  <button
                    type="button"
                    onClick={() => handleForgotPassword('Farmer')}
                    className="text-green-700 hover:underline font-medium cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                  <Link to="/register/farmer" className="text-green-700 hover:underline font-medium">
                    Register as Farmer
                  </Link>
                </div>

                {/* Demo account */}
                <div className="mx-4 mb-4 bg-green-50 border border-green-200 rounded-xl p-3">
                  <button
                    type="button"
                    onClick={fillFarmerDemo}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <User className="w-4 h-4 text-green-700" />
                      <span className="font-bold text-sm text-green-800">Demo Farmer Account</span>
                    </div>
                    <p className="text-xs text-green-700">
                      Mobile: <span className="font-mono font-semibold">9999900001</span> &nbsp;|&nbsp; Password:{' '}
                      <span className="font-mono font-semibold">Farmer@123</span>
                    </p>
                  </button>
                </div>
              </div>

              {/* ---- BUYER LOGIN ---- */}
              <div className="bg-white/95 backdrop-blur rounded-2xl shadow-lg border-2 border-blue-300 overflow-hidden">
                {/* Card header */}
                <div className="flex items-center gap-4 px-6 pt-6 pb-3">
                  <div className="flex-shrink-0 w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center border-2 border-blue-300">
                    <ShoppingCart className="w-8 h-8 text-blue-700" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-blue-800">{t('buyerLogin')}</h2>
                    <p className="text-sm text-blue-600">{t('findBestAgriProducts')}</p>
                  </div>
                </div>

                {/* Form */}
                <form
                  className="px-6 pb-2 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleLogin(buyerPhone, buyerPassword, setBuyerLoading, 'buyer');
                  }}
                >
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="tel"
                      required
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      placeholder="Mobile Number"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
                    />
                  </div>
                  <PasswordInput
                    value={buyerPassword}
                    onChange={setBuyerPassword}
                    borderColor="border-blue-200"
                    focusRing="focus:ring-blue-400"
                  />
                  <button
                    type="submit"
                    disabled={buyerLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition disabled:opacity-50 cursor-pointer shadow-md"
                  >
                    {buyerLoading ? (
                      <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <ShoppingCart className="w-4 h-4" />
                    )}
                    Login
                  </button>
                </form>

                {/* Divider */}
                <div className="flex items-center px-6 py-1">
                  <div className="flex-1 border-t border-gray-200" />
                  <span className="mx-3 text-xs text-gray-400 font-medium">OR</span>
                  <div className="flex-1 border-t border-gray-200" />
                </div>

                {/* OTP button */}
                <div className="px-6 pb-2">
                  <button
                    type="button"
                    onClick={() => openOtpModal('buyer', buyerPhone)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 border-blue-300 text-blue-700 font-semibold text-sm hover:bg-blue-50 transition cursor-pointer"
                  >
                    <Smartphone className="w-4 h-4" />
                    Login with Mobile OTP
                    <span className="ml-1 px-1.5 py-0.5 bg-blue-100 text-blue-800 text-[10px] font-bold rounded">
                      Free
                    </span>
                  </button>
                </div>

                {/* Links */}
                <div className="flex items-center justify-center gap-4 text-xs px-6 pb-3">
                  <button
                    type="button"
                    onClick={() => handleForgotPassword('Buyer')}
                    className="text-blue-700 hover:underline font-medium cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                  <Link to="/register/buyer" className="text-blue-700 hover:underline font-medium">
                    Register as Buyer
                  </Link>
                </div>

                {/* Demo account */}
                <div className="mx-4 mb-4 bg-blue-50 border border-blue-200 rounded-xl p-3">
                  <button
                    type="button"
                    onClick={fillBuyerDemo}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <User className="w-4 h-4 text-blue-700" />
                      <span className="font-bold text-sm text-blue-800">Demo Buyer Account</span>
                    </div>
                    <p className="text-xs text-blue-700">
                      Mobile: <span className="font-mono font-semibold">9999800001</span> &nbsp;|&nbsp; Password:{' '}
                      <span className="font-mono font-semibold">Buyer@123</span>
                    </p>
                  </button>
                </div>
              </div>

              {/* ---- ADMIN LOGIN ---- */}
              <div className="bg-white/95 backdrop-blur rounded-2xl shadow-lg border-2 border-purple-300 overflow-hidden md:col-span-2 lg:col-span-1">
                {/* Card header */}
                <div className="flex items-center gap-4 px-6 pt-6 pb-3">
                  <div className="flex-shrink-0 w-16 h-16 rounded-full bg-purple-100 flex items-center justify-center border-2 border-purple-300">
                    <Settings className="w-8 h-8 text-purple-700" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-purple-800">{t('adminLogin')}</h2>
                    <p className="text-sm text-purple-600">{t('managePlatform')}</p>
                  </div>
                </div>

                {/* Form */}
                <form
                  className="px-6 pb-2 space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleLogin(adminEmail, adminPassword, setAdminLoading, 'admin');
                  }}
                >
                  <div className="relative">
                    <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="Admin Email"
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-purple-200 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400 text-sm"
                    />
                  </div>
                  <PasswordInput
                    value={adminPassword}
                    onChange={setAdminPassword}
                    borderColor="border-purple-200"
                    focusRing="focus:ring-purple-400"
                  />
                  <button
                    type="submit"
                    disabled={adminLoading}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-sm transition disabled:opacity-50 cursor-pointer shadow-md"
                  >
                    {adminLoading ? (
                      <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full" />
                    ) : (
                      <Shield className="w-4 h-4" />
                    )}
                    Login
                  </button>
                </form>

                {/* Spacer for visual balance (no OTP / links for admin) */}
                <div className="h-[88px]" />

                {/* Demo account */}
                <div className="mx-4 mb-4 bg-purple-50 border border-purple-200 rounded-xl p-3">
                  <button
                    type="button"
                    onClick={fillAdminDemo}
                    className="w-full text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <Settings className="w-4 h-4 text-purple-700" />
                      <span className="font-bold text-sm text-purple-800">Demo Admin Account</span>
                    </div>
                    <p className="text-xs text-purple-700">
                      Email: <span className="font-mono font-semibold">admin@agriconnect.com</span>
                    </p>
                    <p className="text-xs text-purple-700">
                      Password: <span className="font-mono font-semibold">Admin@123</span>
                    </p>
                  </button>
                </div>
              </div>
            </div>
          </main>
        </div>
      </div>

      {/* ========== FOOTER ========== */}
      <footer className="bg-[#1B4332] py-5">
        <div className="max-w-6xl mx-auto px-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <Leaf className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-sm font-semibold">{t('smartFarming')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <TrendingUp className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-sm font-semibold">{t('realTimeBidding')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <Handshake className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-sm font-semibold">{t('directTrading')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <ShieldCheck className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-sm font-semibold">{t('secureTrusted')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <Globe className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-sm font-semibold">{t('available22Lang')}</span>
          </div>
        </div>
      </footer>

      {/* ========== MOBILE OTP MODAL ========== */}
      {otpModalRole && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">
              {otpModalRole === 'farmer' ? 'Farmer' : 'Buyer'} Mobile OTP Verification
            </h3>
            <p className="text-xs text-gray-500">
              Verify your 10-digit mobile number via OTP, then sign in with your account password.
            </p>
            <input
              type="tel"
              value={otpPhone}
              onChange={(e) => setOtpPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
            {otpSent && (
              <input
                type="text"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="Enter OTP (123456 in dev mode)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            )}
            <div className="flex items-center gap-2">
              {!otpSent ? (
                <button
                  type="button"
                  disabled={otpBusy}
                  onClick={handleRequestOtp}
                  className="flex-1 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {otpBusy ? 'Sending...' : 'Send OTP'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={otpBusy}
                  onClick={handleVerifyOtp}
                  className="flex-1 py-2.5 rounded-xl bg-[#1B4332] hover:bg-[#2D6A4F] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {otpBusy ? 'Verifying...' : 'Verify OTP'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOtpModalRole(null)}
                className="px-4 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-semibold hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
