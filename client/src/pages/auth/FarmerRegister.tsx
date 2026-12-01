import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { api } from '../../config/api';
import { Button, Badge } from '../../components/ui/UI';
import { CROP_CATEGORIES, INDIAN_STATES, LANGUAGES_22 } from '../../config/constants';
import toast from 'react-hot-toast';
import { Sprout, Phone, Lock, Eye, EyeOff, User, Mail, MapPin, Globe, CheckCircle2, AlertCircle, Volume2 } from 'lucide-react';

export function FarmerRegister() {
  const { register } = useAuth();
  const { setLanguage } = useLanguage();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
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
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    phone: '',
    otp: '',
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    state: 'Karnataka',
    district: 'Shivamogga',
    village: '',
    farmingExperience: 5,
    primaryCrops: ['Tomato'] as string[],
    language: 'kn',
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

  const handleVerifyAndContinue = async () => {
    if (!otpSent) {
      toast.error('Please click "Send OTP" first');
      return;
    }
    if (!form.otp || form.otp.trim().length < 4) {
      toast.error('Please enter the OTP received on your mobile');
      return;
    }

    setVerifyingOtp(true);
    setOtpError('');
    try {
      await api.post('/auth/verify-otp', {
        phone: form.phone.replace(/[\s\-()]/g, ''),
        otp: form.otp.trim(),
      });
      setOtpVerified(true);
      toast.success('Mobile number verified!');
      setStep(2);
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

  const toggleCrop = (crop: string) => {
    setForm((prev) => ({
      ...prev,
      primaryCrops: prev.primaryCrops.includes(crop)
        ? prev.primaryCrops.filter((c) => c !== crop)
        : [...prev.primaryCrops, crop],
    }));
  };

  const handleStep2Continue = () => {
    if (!form.name.trim()) return toast.error('Please enter your full name');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match');
    setStep(3);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword: _cp, ...payload } = form;
      await register({ ...payload, role: 'farmer' });
      if (form.language) {
        setLanguage(form.language);
      }
      toast.success('Farmer account created FREE! +250 Reward Points credited. Complete your profile details next.');
      navigate('/farmer/profile?onboarding=1');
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
          'linear-gradient(135deg, rgba(183,228,199,0.4) 0%, rgba(216,243,220,0.3) 50%, rgba(255,255,255,0.2) 100%), url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920&q=80") center/cover no-repeat',
      }}
    >
      <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px]" />
      <div className="relative z-10 w-full max-w-xl bg-white/95 backdrop-blur rounded-2xl shadow-xl border-2 border-green-300 p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-full bg-green-100 border-2 border-green-300 flex items-center justify-center text-green-700 shrink-0">
              <Sprout className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-green-800">Farmer Registration</h1>
              <p className="text-sm text-green-600 font-medium">Step {step} of 4 • Sell Your Produce Directly</p>
            </div>
          </div>
          <Badge color="green">100% FREE</Badge>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[1, 2, 3, 4].map((s) => (
            <div key={s} className={`h-2 rounded-full transition-colors ${s <= step ? 'bg-green-700' : 'bg-green-100'}`} />
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Indian Mobile Number</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                    <input
                      type="tel"
                      required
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
                      placeholder="10-digit mobile (e.g. 9876543210)"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    loading={sendingOtp}
                    disabled={cooldown > 0 || sendingOtp}
                    onClick={handleRequestOtp}
                  >
                    {cooldown > 0 ? `Resend (${cooldown}s)` : otpSent ? 'Resend OTP' : 'Send OTP'}
                  </Button>
                </div>
              </div>

              {alreadyRegistered && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl p-3.5 text-sm text-amber-900 flex items-start gap-2.5">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold">This mobile number is already registered.</p>
                    <p className="text-xs">Please sign in using your mobile number and password.</p>
                    <Link to="/login" className="inline-block text-xs font-bold text-green-700 underline mt-1">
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
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-xs text-green-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0" />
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
                    Valid for 5 minutes. Click &quot;Verify OTP &amp; Continue&quot; below.
                  </p>
                </div>
              )}

              {otpSent && otpMode === 'development_mock' && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-xs text-green-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-700 shrink-0" />
                  <span>
                    {devHint || `Development Mode: Use OTP 123456 for ${maskedPhone}.`} Valid for 5 minutes.
                  </span>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Enter 6-Digit OTP</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={form.otp}
                  onChange={(e) => setForm({ ...form, otp: e.target.value })}
                  placeholder="Enter OTP received via SMS"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400 tracking-widest font-semibold"
                />
              </div>

              <Button
                type="button"
                loading={verifyingOtp}
                className="w-full bg-green-700 hover:bg-green-800"
                size="lg"
                onClick={handleVerifyAndContinue}
              >
                {otpVerified ? 'Verified • Continue' : 'Verify OTP & Continue'}
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Email (Optional)</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="farmer@example.com"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Password (min 6 chars)</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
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
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setStep(1)}>Back</Button>
                <Button type="button" className="flex-1 bg-green-700 hover:bg-green-800" onClick={handleStep2Continue}>
                  Continue
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">State</label>
                  <select
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                  >
                    {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">District</label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                    <input
                      required
                      value={form.district}
                      onChange={(e) => setForm({ ...form, district: e.target.value })}
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                    />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Village</label>
                  <input
                    value={form.village}
                    onChange={(e) => setForm({ ...form, village: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    min={0}
                    value={form.farmingExperience}
                    onChange={(e) => setForm({ ...form, farmingExperience: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Primary Crops</label>
                <div className="flex flex-wrap gap-2">
                  {CROP_CATEGORIES.slice(0, 10).map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => toggleCrop(c)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer transition ${
                        form.primaryCrops.includes(c) ? 'bg-green-700 text-white border-green-700' : 'bg-white text-gray-700 border-green-200 hover:bg-green-50'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setStep(2)}>Back</Button>
                <Button type="button" className="flex-1 bg-green-700 hover:bg-green-800" onClick={() => setStep(4)}>Continue</Button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-green-700" />
                  Choose Your Preferred Language (22 Scheduled Indian Languages + English)
                </label>
                <select
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-green-200 focus:outline-none focus:ring-2 focus:ring-green-400"
                >
                  {LANGUAGES_22.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.nativeName} — {l.name}
                    </option>
                  ))}
                </select>
              </div>
              {(() => {
                const selectedLang = LANGUAGES_22.find((l) => l.code === form.language) || LANGUAGES_22[0];
                return (
                  <div
                    dir={selectedLang.rtl ? 'rtl' : 'ltr'}
                    className="bg-emerald-50 border border-emerald-200 rounded-xl p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-900">
                        Preview: {selectedLang.nativeName} ({selectedLang.name})
                      </span>
                      {selectedLang.ttsSupported ? (
                        <button
                          type="button"
                          onClick={() => {
                            if ('speechSynthesis' in window && selectedLang.sampleGreeting) {
                              window.speechSynthesis.cancel();
                              const u = new SpeechSynthesisUtterance(selectedLang.sampleGreeting);
                              u.lang = selectedLang.bcp47 || 'en-IN';
                              window.speechSynthesis.speak(u);
                            }
                          }}
                          className="text-xs px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 font-semibold flex items-center gap-1 hover:bg-emerald-100 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" /> Hear Greeting
                        </button>
                      ) : (
                        <span className="text-[11px] text-amber-700 font-medium">Text UI supported (Voice unavailable)</span>
                      )}
                    </div>
                    <p className="text-sm text-emerald-950 font-medium">{selectedLang.sampleGreeting}</p>
                  </div>
                );
              })()}
              <div className="bg-green-50 border border-green-200 rounded-xl p-3.5 text-xs text-green-800">
                You will receive <strong>+250 Welcome Reward Points</strong> upon completing your free farmer registration.
              </div>
              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setStep(3)}>Back</Button>
                <Button type="submit" loading={loading} className="flex-1 bg-green-700 hover:bg-green-800" size="lg">
                  Complete Free Registration
                </Button>
              </div>
            </div>
          )}
        </form>

        <div className="text-center text-xs text-gray-600 pt-2 border-t border-gray-100">
          Already registered?{' '}
          <Link to="/login" className="text-green-700 font-bold hover:underline">
            Sign in to Farmer Portal
          </Link>
        </div>
      </div>
    </div>
  );
}
