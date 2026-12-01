import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { api } from '../../config/api';
import { AppNotification } from '../../types';
import { RoleTheme } from '../ui/UI';
import { LANGUAGES_22 } from '../../config/constants';
import {
  Bell,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Settings,
  Sprout,
  Sun,
  User,
  X,
} from 'lucide-react';

export interface SidebarNavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
  matchPaths?: string[];
  exact?: boolean;
}

export function DashboardShell({
  theme,
  navItems,
  children,
}: {
  theme: RoleTheme;
  navItems: SidebarNavItem[];
  children?: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const { data: notifData } = useQuery<{ notifications: AppNotification[]; unreadCount: number }>({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
    enabled: Boolean(user),
    staleTime: 30000,
  });

  const themeStyles = {
    green: {
      activeNav: 'bg-gradient-to-r from-[#1B4332] to-[#2D6A4F] text-white shadow-md',
      hoverNav: 'text-gray-700 hover:bg-green-50 hover:text-green-800',
      avatarBg: 'bg-emerald-600 text-white',
      taglineBg: 'bg-green-50/90 border-green-200 text-green-900',
      logoBg: 'bg-[#1B4332]',
      backdropOverlay:
        'linear-gradient(180deg, rgba(20,51,38,0.38) 0%, rgba(20,51,38,0.18) 55%, rgba(20,51,38,0.32) 100%)',
    },
    blue: {
      activeNav: 'bg-gradient-to-r from-blue-700 to-blue-600 text-white shadow-md',
      hoverNav: 'text-gray-700 hover:bg-blue-50 hover:text-blue-800',
      avatarBg: 'bg-blue-600 text-white',
      taglineBg: 'bg-blue-50/90 border-blue-200 text-blue-900',
      logoBg: 'bg-blue-700',
      backdropOverlay:
        'linear-gradient(180deg, rgba(30,58,138,0.42) 0%, rgba(30,64,175,0.20) 55%, rgba(30,58,138,0.35) 100%)',
    },
    purple: {
      activeNav: 'bg-gradient-to-r from-purple-700 to-purple-600 text-white shadow-md',
      hoverNav: 'text-gray-700 hover:bg-purple-50 hover:text-purple-800',
      avatarBg: 'bg-purple-600 text-white',
      taglineBg: 'bg-purple-50/90 border-purple-200 text-purple-900',
      logoBg: 'bg-purple-700',
      backdropOverlay:
        'linear-gradient(180deg, rgba(88,28,135,0.42) 0%, rgba(107,33,168,0.20) 55%, rgba(88,28,135,0.35) 100%)',
    },
  }[theme];

  const isItemActive = (item: SidebarNavItem) => {
    const currentFull = location.pathname + location.search;
    if (item.to.includes('?')) {
      return currentFull === item.to;
    }
    if (item.exact) {
      return location.pathname === item.to && !location.search;
    }
    if (location.pathname === item.to) return true;
    if (item.matchPaths) {
      return item.matchPaths.some((p) => location.pathname.startsWith(p));
    }
    return false;
  };

  const profileRoute =
    user?.role === 'farmer'
      ? '/farmer/profile'
      : user?.role === 'buyer'
      ? '/buyer/profile'
      : '/admin/profile';

  const SidebarContent = (
    <div className="flex flex-col h-full justify-between p-4 overflow-y-auto">
      <div className="space-y-6">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 px-2 pt-1 shrink-0">
          <img
            src="/logo.jpg"
            alt="AgriConnect AI"
            className="w-9 h-9 rounded-full object-cover shadow-sm border border-emerald-400/50 shrink-0"
          />
          <span className="font-extrabold text-lg tracking-tight text-[#1B4332]">
            AgriConnect <span className="text-[#40916C]">AI</span>
          </span>
        </Link>

        {/* Nav Items */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const active = isItemActive(item);
            return (
              <Link
                key={item.label}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active ? themeStyles.activeNav : themeStyles.hoverNav
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Tagline Card */}
      <div className={`mt-6 rounded-2xl border p-4 text-center space-y-1.5 shrink-0 ${themeStyles.taglineBg}`}>
        <Sprout className="w-5 h-5 mx-auto text-emerald-700" />
        <p className="text-xs font-semibold italic leading-snug">
          &ldquo;Growing Together for a Better Tomorrow&rdquo;
        </p>
      </div>
    </div>
  );

  return (
    <div
      className="min-h-screen flex relative bg-cover bg-center bg-fixed"
      style={{
        backgroundImage: `${themeStyles.backdropOverlay}, url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920&q=80")`,
      }}
    >
      {/* Desktop Sticky Frosted Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white/92 backdrop-blur-md border-r border-white/60 shadow-xl z-30 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 bg-white/95 backdrop-blur-md h-full shadow-2xl z-10">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Frosted Header Bar */}
        <header className="h-16 px-4 sm:px-8 flex items-center justify-between bg-black/15 backdrop-blur-xs border-b border-white/15 text-white z-20 sticky top-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="lg:hidden font-extrabold text-base tracking-tight">
              AgriConnect AI
            </Link>
          </div>

          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <div className="hidden sm:flex items-center gap-1.5 bg-white/15 border border-white/25 rounded-full px-3 py-1.5 text-xs">
              <Globe className="w-3.5 h-3.5" />
              <select
                aria-label="Select Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-transparent text-white font-medium focus:outline-none cursor-pointer max-w-[100px]"
              >
                {LANGUAGES_22.map((l) => (
                  <option key={l.code} value={l.code} className="text-gray-900">
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setProfileOpen(false);
                }}
                className="p-2 rounded-full bg-white/15 hover:bg-white/25 relative cursor-pointer"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {(notifData?.unreadCount ?? 0) > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {notifData!.unreadCount > 9 ? '9+' : notifData!.unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white text-gray-900 rounded-2xl shadow-2xl border border-gray-100 p-4 z-50 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="font-bold text-sm">Notifications</span>
                    <span className="text-xs text-gray-500">{notifData?.notifications?.length ?? 0} recent</span>
                  </div>
                  {!notifData?.notifications || notifData.notifications.length === 0 ? (
                    <p className="text-xs text-gray-500 py-3 text-center">No notifications yet.</p>
                  ) : (
                    <div className="max-h-60 overflow-y-auto space-y-2">
                      {notifData.notifications.slice(0, 5).map((n) => (
                        <div key={n._id} className="p-2.5 rounded-xl bg-gray-50 text-xs">
                          <p className="font-semibold text-gray-900">{n.title}</p>
                          <p className="text-gray-600 mt-0.5">{n.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/25 rounded-full pl-1.5 pr-3 py-1 cursor-pointer"
              >
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold ${themeStyles.avatarBg}`}>
                  {user?.name?.charAt(0).toUpperCase() || 'U'}
                </div>
                <span className="text-xs sm:text-sm font-semibold max-w-[110px] truncate">{user?.name}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white text-gray-900 rounded-2xl shadow-2xl border border-gray-100 p-2 z-50 space-y-1">
                  <div className="px-3 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold truncate">{user?.name}</p>
                    <p className="text-[11px] text-gray-500 capitalize">{user?.role} Portal</p>
                  </div>
                  <Link
                    to={profileRoute}
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <Settings className="w-3.5 h-3.5" /> {t('profileSettings')}
                  </Link>
                  <Link
                    to="/language"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <User className="w-3.5 h-3.5" /> {t('available22Lang')}
                  </Link>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                      navigate('/login');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" /> {t('logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {children ?? <Outlet />}
        </main>

        {/* Subtle Frosted Bottom Bar */}
        <footer className="bg-white/85 backdrop-blur-md border-t border-white/60 px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600">
          <div className="flex items-center gap-2 font-medium">
            <Sun className="w-4 h-4 text-amber-500" />
            <span>AgriConnect AI • Live Market Ready</span>
          </div>
          <div className="flex items-center gap-2 font-semibold text-emerald-800">
            <Sprout className="w-3.5 h-3.5" />
            <span>Smart Farming • Better Future</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
