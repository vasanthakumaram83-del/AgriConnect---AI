import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { api } from '../../config/api';
import { Logo } from '../common/Logo';
import { LANGUAGES_22 } from '../../config/constants';
import { AppNotification } from '../../types';
import {
  Bell,
  LogOut,
  Menu,
  X,
  Globe,
  Wifi,
  WifiOff,
  Search,
  User,
  Settings,
  ChevronRight,
  LayoutDashboard,
} from 'lucide-react';

export function Navbar() {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const { data: notifData } = useQuery<{ notifications: AppNotification[]; unreadCount: number }>({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
    enabled: Boolean(user),
    staleTime: 30000,
  });

  const dashboardPath =
    user?.role === 'farmer'
      ? '/farmer/dashboard'
      : user?.role === 'buyer'
      ? '/buyer/dashboard'
      : user?.role === 'admin'
      ? '/admin/dashboard'
      : '/login';

  const roleBtnClass =
    user?.role === 'buyer'
      ? 'bg-blue-600 hover:bg-blue-700'
      : user?.role === 'admin'
      ? 'bg-purple-600 hover:bg-purple-700'
      : 'bg-[#1B4332] hover:bg-[#2D6A4F]';

  const roleBadgeClass =
    user?.role === 'buyer'
      ? 'bg-blue-100 text-blue-800'
      : user?.role === 'admin'
      ? 'bg-purple-100 text-purple-800'
      : 'bg-green-100 text-green-800';

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/buyer/marketplace?search=${encodeURIComponent(q)}` : '/buyer/marketplace');
    setOpen(false);
  };

  const navLinkClass = (path: string) =>
    `px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
      location.pathname.startsWith(path)
        ? 'bg-[#D8F3DC] text-[#1B4332]'
        : 'text-gray-700 hover:text-[#1B4332] hover:bg-emerald-50/60'
    }`;

  const pathSegments = location.pathname.split('/').filter(Boolean);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-emerald-100 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          <Link to="/buyer/marketplace" className={navLinkClass('/buyer/marketplace')}>
            {t('marketplace')}
          </Link>
          <Link to="/market" className={navLinkClass('/market')}>
            {t('marketIntel')}
          </Link>
          <Link to="/equipment" className={navLinkClass('/equipment')}>
            {t('equipment')}
          </Link>
          <Link to="/how-it-works" className={navLinkClass('/how-it-works')}>
            {t('howItWorks')}
          </Link>
          <Link to="/about" className={navLinkClass('/about')}>
            {t('about')}
          </Link>
        </nav>

        <form onSubmit={handleSearch} className="hidden xl:flex items-center relative w-56">
          <Search className="w-4 h-4 text-gray-400 absolute left-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search crops..."
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-gray-200 bg-gray-50 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#40916C]"
          />
        </form>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <div
            className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border ${
              connected ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-500 border-gray-200'
            }`}
            title={connected ? 'Real-time Socket.IO connected' : 'Socket.IO offline'}
          >
            {connected ? <Wifi className="w-3.5 h-3.5 text-emerald-600" /> : <WifiOff className="w-3.5 h-3.5 text-gray-400" />}
            <span className="font-semibold">{connected ? 'Live' : 'Offline'}</span>
          </div>

          <button
            onClick={() => { setLangOpen(true); setProfileOpen(false); setNotifOpen(false); }}
            title="Select Language"
            className="p-2 rounded-xl text-gray-600 hover:bg-gray-100 flex items-center gap-1.5 text-sm font-medium border border-gray-200 bg-gray-50/70"
          >
            <Globe className="w-4 h-4 text-[#1B4332]" />
            <span className="hidden sm:inline text-xs font-semibold uppercase text-[#1B4332]">{language}</span>
          </button>

          {user ? (
            <div className="flex items-center gap-2 relative">
              <Link
                to={dashboardPath}
                className={`px-3.5 py-2 rounded-xl text-white text-xs sm:text-sm font-semibold transition-colors flex items-center gap-1.5 ${roleBtnClass}`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                {t('dashboard')}
              </Link>

              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    setProfileOpen(false);
                  }}
                  className="p-2 rounded-xl hover:bg-gray-100 text-gray-700 relative cursor-pointer"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {(notifData?.unreadCount ?? 0) > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {notifData!.unreadCount > 9 ? '9+' : notifData!.unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 p-4 z-50 space-y-3">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                      <span className="font-bold text-sm text-gray-900">Notifications</span>
                      <span className="text-xs text-gray-500">{notifData?.notifications?.length ?? 0} recent</span>
                    </div>
                    {!notifData?.notifications || notifData.notifications.length === 0 ? (
                      <p className="text-xs text-gray-500 py-3 text-center">No notifications yet.</p>
                    ) : (
                      <div className="max-h-64 overflow-y-auto space-y-2">
                        {notifData.notifications.slice(0, 5).map((n) => (
                          <div key={n._id} className="p-2.5 rounded-xl bg-gray-50 text-xs">
                            <p className="font-semibold text-gray-900">{n.title}</p>
                            <p className="text-gray-600 mt-0.5">{n.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                    <Link
                      to={dashboardPath}
                      onClick={() => setNotifOpen(false)}
                      className="block text-center text-xs font-semibold text-[#1B4332] hover:underline pt-1"
                    >
                      View all in Dashboard →
                    </Link>
                  </div>
                )}
              </div>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(!profileOpen);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer"
                >
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${roleBadgeClass}`}>
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs font-semibold text-gray-800 max-w-[80px] truncate">{user.name}</span>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 p-2 z-50 space-y-1">
                    <div className="px-3 py-2 border-b border-gray-100">
                      <p className="text-xs font-bold text-gray-900 truncate">{user.name}</p>
                      <p className="text-[11px] text-gray-500 capitalize">{user.role} Account</p>
                    </div>
                    <Link
                      to={dashboardPath}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Settings className="w-3.5 h-3.5" /> Profile & Settings
                    </Link>
                    <Link
                      to="/language"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-gray-700 hover:bg-gray-50"
                    >
                      <Globe className="w-3.5 h-3.5" /> 22 Languages
                    </Link>
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> {t('logout')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[#1B4332] hover:bg-emerald-50">
                {t('login')}
              </Link>
              <Link
                to="/register/farmer"
                className="px-4 py-2 rounded-xl bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#2D6A4F] shadow-sm"
              >
                {t('startSelling')}
              </Link>
            </div>
          )}
        </div>

        <button className="md:hidden p-2 rounded-xl text-gray-700 hover:bg-gray-100" onClick={() => setOpen(!open)}>
          {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Breadcrumbs bar on inner pages */}
      {location.pathname !== '/' && location.pathname !== '/login' && pathSegments.length > 0 && (
        <div className="bg-emerald-50/50 border-t border-emerald-100/80 px-4 sm:px-6 lg:px-8 py-1.5">
          <div className="max-w-7xl mx-auto flex items-center gap-1.5 text-xs text-gray-500 overflow-x-auto whitespace-nowrap">
            <Link to="/" className="hover:text-[#1B4332] font-medium">
              Home
            </Link>
            {pathSegments.map((seg, idx) => {
              const href = '/' + pathSegments.slice(0, idx + 1).join('/');
              const label = seg.replace(/-/g, ' ');
              const isLast = idx === pathSegments.length - 1;
              return (
                <span key={href} className="inline-flex items-center gap-1.5 capitalize">
                  <ChevronRight className="w-3 h-3 text-gray-400" />
                  {isLast ? (
                    <span className="font-semibold text-[#1B4332]">{label.length > 20 ? 'Details' : label}</span>
                  ) : (
                    <Link to={href} className="hover:text-[#1B4332]">
                      {label}
                    </Link>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-3 text-sm shadow-lg">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search crops..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 bg-gray-50 text-sm"
            />
          </form>
          <Link to="/buyer/marketplace" onClick={() => setOpen(false)} className="block py-1.5 font-semibold text-gray-800">
            {t('marketplace')}
          </Link>
          <Link to="/market" onClick={() => setOpen(false)} className="block py-1.5 font-semibold text-gray-800">
            {t('marketIntel')}
          </Link>
          <Link to="/equipment" onClick={() => setOpen(false)} className="block py-1.5 font-semibold text-gray-800">
            {t('equipment')}
          </Link>
          <Link to="/how-it-works" onClick={() => setOpen(false)} className="block py-1.5 font-semibold text-gray-800">
            {t('howItWorks')}
          </Link>
          <Link to="/language" onClick={() => setOpen(false)} className="block py-1.5 font-semibold text-gray-800">
            {t('available22Lang')}
          </Link>
          {user ? (
            <div className="pt-2 border-t border-gray-100 space-y-2">
              <Link to={dashboardPath} onClick={() => setOpen(false)} className="flex items-center gap-2 py-2 font-bold text-[#1B4332]">
                <LayoutDashboard className="w-4 h-4" /> {t('dashboard')}
              </Link>
              <Link to="/profile" onClick={() => setOpen(false)} className="flex items-center gap-2 py-1.5 font-medium text-gray-700">
                <User className="w-4 h-4" /> Profile & Settings
              </Link>
              <button
                onClick={() => {
                  logout();
                  setOpen(false);
                  navigate('/');
                }}
                className="flex items-center gap-2 py-1.5 text-red-600 font-semibold"
              >
                <LogOut className="w-4 h-4" /> {t('logout')}
              </button>
            </div>
          ) : (
            <div className="flex gap-2 pt-2">
              <Link to="/login" onClick={() => setOpen(false)} className="flex-1 text-center py-2.5 border border-gray-300 rounded-xl font-semibold">
                {t('login')}
              </Link>
              <Link
                to="/register/farmer"
                onClick={() => setOpen(false)}
                className="flex-1 text-center py-2.5 bg-[#1B4332] text-white rounded-xl font-semibold"
              >
                Sell Now
              </Link>
            </div>
          )}
        </div>
      )}
    </header>

    {/* Language Selection Modal */}
    {langOpen && (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        onClick={() => setLangOpen(false)}
      >
        <div
          className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 max-h-[80vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-900">🌐 {t('selectLanguage')}</h2>
              <p className="text-sm text-gray-500 mt-0.5">{t('chooseLanguageDesc')}</p>
            </div>
            <button onClick={() => setLangOpen(false)} className="p-2 rounded-xl hover:bg-gray-100">
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {LANGUAGES_22.map((lang) => (
              <button
                key={lang.code}
                onClick={() => { setLanguage(lang.code); setLangOpen(false); }}
                className={`flex flex-col items-start p-3 rounded-xl border-2 transition-all text-left ${
                  language === lang.code
                    ? 'border-emerald-500 bg-emerald-50'
                    : 'border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/40'
                }`}
              >
                <span className="font-bold text-gray-900 text-sm">{lang.nativeName}</span>
                <span className="text-xs text-gray-500 mt-0.5">{lang.name}</span>
                {lang.sttSupported && (
                  <span className="text-xs text-emerald-600 font-semibold mt-1">🎤 Voice</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    )}
    </>
  );
}
