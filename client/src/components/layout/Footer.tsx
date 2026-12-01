import { Link } from 'react-router-dom';
import { Logo } from '../common/Logo';
import { useLanguage } from '../../contexts/LanguageContext';
import { Leaf, TrendingUp, Handshake, ShieldCheck, Globe } from 'lucide-react';

export function Footer() {
  const { t } = useLanguage();
  return (
    <footer className="bg-[#1B4332] text-white mt-16">
      {/* Feature Trust Strip matching Login Page */}
      <div className="border-b border-white/10 bg-[#143326] py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <Leaf className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-xs sm:text-sm font-semibold">{t('smartFarming')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <TrendingUp className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-xs sm:text-sm font-semibold">{t('realTimeBidding')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <Handshake className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-xs sm:text-sm font-semibold">{t('directTrading')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <ShieldCheck className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-xs sm:text-sm font-semibold">{t('secureTrusted')}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-green-800 rounded-lg">
              <Globe className="w-4 h-4 text-green-300" />
            </div>
            <span className="text-white text-xs sm:text-sm font-semibold">{t('available22Lang')}</span>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <Logo light />
          <p className="text-sm text-[#D8F3DC]/80">
            {t('tagline')}
          </p>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm uppercase tracking-wider text-[#B7E4C7]">Platform</h4>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link to="/buyer/marketplace" className="hover:text-white">{t('liveMarketplace')}</Link></li>
            <li><Link to="/market" className="hover:text-white">{t('marketIntel')}</Link></li>
            <li><Link to="/equipment" className="hover:text-white">{t('equipment')}</Link></li>
            <li><Link to="/language" className="hover:text-white">{t('available22Lang')}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm uppercase tracking-wider text-[#B7E4C7]">Get Started</h4>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link to="/register/farmer" className="hover:text-white">{t('registerFarmer')}</Link></li>
            <li><Link to="/register/buyer" className="hover:text-white">{t('registerBuyer')}</Link></li>
            <li><Link to="/how-it-works" className="hover:text-white">{t('howItWorks')}</Link></li>
            <li><Link to="/contact" className="hover:text-white">{t('contact')}</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3 text-sm uppercase tracking-wider text-[#B7E4C7]">Legal &amp; Trust</h4>
          <ul className="space-y-2 text-sm text-white/80">
            <li><Link to="/about" className="hover:text-white">{t('about')}</Link></li>
            <li><Link to="/privacy" className="hover:text-white">{t('privacy')}</Link></li>
            <li><Link to="/terms" className="hover:text-white">{t('terms')}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        © {new Date().getFullYear()} AgriConnect AI. Zero Farmer Registration Fees.
      </div>
    </footer>
  );
}
