import { Link } from 'react-router-dom';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  TrendingUp,
  Gavel,
  Bot,
  Languages,
  Gift,
  ShoppingBag,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Users,
  Wallet,
  Sprout,
  ShoppingCart,
  Shield,
} from 'lucide-react';

export function Home() {
  const { t } = useLanguage();

  const features = [
    {
      icon: <Gavel className="w-6 h-6" />,
      title: 'Stock-Market Live Bidding',
      desc: 'Multiple verified buyers compete in real time for your harvest with transparent price discovery.',
    },
    {
      icon: <Bot className="w-6 h-6" />,
      title: 'AgriBot AI Companion',
      desc: 'Multi-agent AI compares bids, explains market trends, and recommends the best selling opportunities.',
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      title: 'AI Market Intelligence',
      desc: 'Track mandi price trends, regional demand heat, and regression-based price forecasts.',
    },
    {
      icon: <Languages className="w-6 h-6" />,
      title: '22 Indian Languages + Voice',
      desc: 'Speak and listen in Kannada, Hindi, Tamil, Telugu, Marathi, and 22 scheduled Indian languages.',
    },
    {
      icon: <Gift className="w-6 h-6" />,
      title: 'Farmer Loyalty Rewards',
      desc: 'Earn platform loyalty points on every listing and sale—redeemable for tools, seeds & fertilizers.',
    },
    {
      icon: <Wallet className="w-6 h-6" />,
      title: 'Buyer Prepaid Wallet',
      desc: 'Razorpay-secured buyer wallets with instant transaction ledgers and digital receipts.',
    },
  ];

  return (
    <div className="bg-gradient-to-b from-emerald-50/40 via-white to-gray-50">
      {/* Hero with subtle agricultural field backdrop */}
      <section
        className="relative text-white py-20 px-4 overflow-hidden"
        style={{
          background:
            'linear-gradient(125deg, rgba(20,51,38,0.94) 0%, rgba(27,67,50,0.88) 55%, rgba(45,106,79,0.85) 100%), url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920&q=80") center/cover no-repeat',
        }}
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 bg-white/15 border border-white/25 px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#D8F3DC]">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Free Farmer Registration • Direct Farm-to-Market</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight tracking-tight">
              {t('tagline')}
            </h1>
            <p className="text-lg text-[#D8F3DC]/90 max-w-xl">
              Eliminate middlemen with India&apos;s intelligent agricultural bidding exchange. Farmers list produce for free, buyers compete with live bids, and AI guides every step.
            </p>
            <div className="flex flex-wrap gap-4 pt-2">
              <Link
                to="/register/farmer"
                className="inline-flex items-center gap-2 bg-white text-[#1B4332] px-6 py-3.5 rounded-xl font-bold hover:bg-[#D8F3DC] transition-all shadow-lg"
              >
                <Sprout className="w-4 h-4" />
                {t('startSelling')}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register/buyer"
                className="inline-flex items-center gap-2 bg-blue-600 text-white border border-blue-400/40 px-6 py-3.5 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg"
              >
                <ShoppingCart className="w-4 h-4" />
                {t('findProducts')}
              </Link>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-md border border-white/25 rounded-3xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="text-sm font-bold text-[#B7E4C7] tracking-wide">LIVE EXCHANGE SNAPSHOT</span>
              <span className="text-xs bg-emerald-500/25 text-emerald-100 px-2.5 py-0.5 rounded-full font-semibold border border-emerald-300/30">
                Real-Time Socket.IO
              </span>
            </div>
            <div className="space-y-3">
              {[
                { crop: 'Grade A Tomatoes (500 kg)', loc: 'Sagara, Karnataka', bid: '₹38/kg', bids: '2 Live Bids' },
                { crop: 'Nashik Red Onions (1,200 kg)', loc: 'Niphad, Maharashtra', bid: '₹30/kg', bids: '1 Live Bid' },
                { crop: 'Sona Masoori Rice (20 quintal)', loc: 'Shivamogga, Karnataka', bid: '₹4,200/qtl', bids: 'Open for Bids' },
              ].map((item, i) => (
                <div key={i} className="bg-white/10 hover:bg-white/15 transition rounded-xl p-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{item.crop}</p>
                    <p className="text-xs text-white/75">{item.loc}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-extrabold text-[#B7E4C7]">{item.bid}</p>
                    <p className="text-[11px] text-white/75">{item.bids}</p>
                  </div>
                </div>
              ))}
            </div>
              <Link to="/buyer/marketplace" className="block text-center text-sm font-bold text-[#D8F3DC] hover:text-white pt-1">
              {t('liveMarketplace')} →
            </Link>
          </div>
        </div>
      </section>

      {/* Metrics */}
      <section className="max-w-7xl mx-auto px-4 -mt-8 relative z-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Farmer Registration Fee', value: '₹0 (Free)' },
            { label: 'Supported Languages', value: '22 Scheduled' },
            { label: 'Bidding Engine', value: 'Real-Time' },
            { label: 'AI Multi-Agent Suite', value: '6 Agents' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white rounded-2xl shadow-md border border-emerald-100 p-5 text-center">
              <p className="text-2xl font-extrabold text-[#1B4332]">{stat.value}</p>
              <p className="text-xs font-semibold text-gray-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Role Portals matching the 3-panel Login theme */}
      <section className="max-w-7xl mx-auto px-4 pt-16 pb-4">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-3xl font-extrabold text-[#1B4332]">Choose Your Trading Portal</h2>
          <p className="text-gray-600 mt-2">Dedicated role-based portals for Farmers, Buyers, and Platform Administrators.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-2xl border-2 border-green-300 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-green-100 border border-green-300 flex items-center justify-center text-green-700">
                <Sprout className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-green-800">{t('farmer')}</h3>
                <p className="text-xs text-green-600">{t('sellProduceDirectly')}</p>
              </div>
            </div>
            <p className="text-sm text-gray-600">List harvests free, compare competing buyer bids in real time, and earn loyalty rewards.</p>
            <div className="flex gap-2">
              <Link to="/register/farmer" className="flex-1 text-center py-2.5 rounded-xl bg-green-700 hover:bg-green-800 text-white text-xs font-bold">
                {t('registerFarmer')}
              </Link>
              <Link to="/login" className="px-4 py-2.5 rounded-xl border border-green-300 text-green-700 text-xs font-bold hover:bg-green-50">
                {t('login')}
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl border-2 border-blue-300 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-100 border border-blue-300 flex items-center justify-center text-blue-700">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-blue-800">{t('buyer')}</h3>
                <p className="text-xs text-blue-600">{t('findBestAgriProducts')}</p>
              </div>
            </div>
            <p className="text-sm text-gray-600">Source Grade-A farm produce directly from growers, place live bids, and settle via prepaid wallet.</p>
            <div className="flex gap-2">
              <Link to="/register/buyer" className="flex-1 text-center py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold">
                {t('registerBuyer')}
              </Link>
              <Link to="/login" className="px-4 py-2.5 rounded-xl border border-blue-300 text-blue-700 text-xs font-bold hover:bg-blue-50">
                {t('login')}
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-2xl border-2 border-purple-300 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-purple-100 border border-purple-300 flex items-center justify-center text-purple-700">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-purple-800">{t('adminLogin')}</h3>
                <p className="text-xs text-purple-600">{t('managePlatform')}</p>
              </div>
            </div>
            <p className="text-sm text-gray-600">Role-protected oversight of users, active listings, live auctions, and immutable audit logs.</p>
            <Link to="/login" className="text-center py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold">
              {t('adminLogin')}
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold text-gray-900">How Direct Bidding Works</h2>
          <p className="text-gray-600 mt-2">Four transparent steps from harvest to direct digital settlement.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { step: '01', title: 'List Produce Free', desc: 'Upload crop photos, quantity, quality grade, and minimum acceptable price.' },
            { step: '02', title: 'Buyers Compete', desc: 'Verified retailers, wholesalers, and processors place live competing bids.' },
            { step: '03', title: 'Compare & Accept', desc: 'Review buyer ratings, delivery terms, and AgriBot recommendations, then accept.' },
            { step: '04', title: 'Settle & Earn Rewards', desc: 'Transaction records automatically and farmers earn loyalty reward points.' },
          ].map((s) => (
            <div key={s.step} className="bg-white rounded-2xl border border-emerald-100 p-6 shadow-sm hover:shadow-md transition">
              <span className="text-xs font-bold text-[#1B4332] bg-[#D8F3DC] px-2.5 py-1 rounded-full">STEP {s.step}</span>
              <h3 className="text-lg font-bold text-gray-900 mt-4">{s.title}</h3>
              <p className="text-sm text-gray-600 mt-2">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="bg-white py-16 border-y border-emerald-100">
        <div className="max-w-7xl mx-auto px-4">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-gray-900">Complete Agricultural Trading Ecosystem</h2>
            <p className="text-gray-600 mt-2">Designed for rural accessibility, financial trust, and transparent price discovery.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-emerald-100 p-6 bg-emerald-50/30 hover:bg-white hover:shadow-md transition-all">
                <div className="w-12 h-12 rounded-xl bg-[#D8F3DC] text-[#1B4332] flex items-center justify-center mb-4">
                  {f.icon}
                </div>
                <h3 className="text-lg font-bold text-gray-900">{f.title}</h3>
                <p className="text-sm text-gray-600 mt-2">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <div className="bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] rounded-3xl p-8 sm:p-12 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-xl">
          <div className="space-y-3 max-w-xl">
            <h2 className="text-3xl font-extrabold">Ready to Trade Without Middlemen?</h2>
            <p className="text-[#D8F3DC]">
              Join AgriConnect AI today—free forever for farmers, with instant OTP verification and multilingual voice assistance.
            </p>
            <div className="flex flex-wrap gap-4 pt-2 text-sm text-[#B7E4C7]">
              <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> Zero Listing Fee</span>
              <span className="inline-flex items-center gap-1"><Users className="w-4 h-4" /> Verified Buyers</span>
              <span className="inline-flex items-center gap-1"><ShoppingBag className="w-4 h-4" /> Equipment Discounts</span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/register/farmer" className="bg-white text-[#1B4332] px-6 py-3.5 rounded-xl font-bold text-center hover:bg-[#D8F3DC] shadow-md">
              Register as Farmer
            </Link>
            <Link to="/login" className="border border-white/30 text-white px-6 py-3.5 rounded-xl font-bold text-center hover:bg-white/10">
              Sign In / Demo
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
