import React from 'react';
import { DashboardShell, SidebarNavItem } from './DashboardShell';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import {
  LayoutDashboard,
  Sprout,
  Store,
  Gift,
  TrendingUp,
  ShoppingBag,
  Settings,
  HelpCircle,
  ShoppingCart,
  Wallet,
  Users,
  ShieldCheck,
  BarChart3,
  Brain,
  Receipt,
  FileText,
} from 'lucide-react';

export const FARMER_NAV_ITEMS: SidebarNavItem[] = [
  {
    label: 'Dashboard',
    to: '/farmer/dashboard',
    icon: <LayoutDashboard className="w-4 h-4" />,
    matchPaths: ['/farmer/listings/'],
    exact: true,
  },
  {
    label: 'Post Harvest',
    to: '/farmer/listings/new',
    icon: <Sprout className="w-4 h-4" />,
  },
  {
    label: 'Live Marketplace',
    to: '/farmer/marketplace',
    icon: <Store className="w-4 h-4" />,
    matchPaths: ['/buyer/marketplace'],
  },
  {
    label: 'Sales & Rewards',
    to: '/farmer/rewards',
    icon: <Gift className="w-4 h-4" />,
  },
  {
    label: 'Transactions',
    to: '/farmer/transactions',
    icon: <Receipt className="w-4 h-4" />,
  },
  {
    label: 'Sales & Transactions',
    to: '/farmer/sales',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    label: 'Mandi Prices',
    to: '/farmer/market',
    icon: <TrendingUp className="w-4 h-4" />,
    matchPaths: ['/market'],
  },
  {
    label: 'Market Intelligence',
    to: '/farmer/market-intelligence',
    icon: <Brain className="w-4 h-4" />,
  },
  {
    label: 'Equipment Shop',
    to: '/farmer/equipment',
    icon: <ShoppingBag className="w-4 h-4" />,
    matchPaths: ['/equipment'],
  },
  {
    label: 'Profile & Settings',
    to: '/farmer/profile',
    icon: <Settings className="w-4 h-4" />,
    matchPaths: ['/profile'],
  },
  {
    label: 'Help & Support',
    to: '/farmer/support',
    icon: <HelpCircle className="w-4 h-4" />,
    matchPaths: ['/contact'],
  },
];

export const BUYER_NAV_ITEMS: SidebarNavItem[] = [
  {
    label: 'Dashboard',
    to: '/buyer/dashboard',
    icon: <LayoutDashboard className="w-4 h-4" />,
    exact: true,
  },
  {
    label: 'Live Marketplace',
    to: '/buyer/marketplace',
    icon: <ShoppingCart className="w-4 h-4" />,
    matchPaths: ['/buyer/marketplace/'],
  },
  {
    label: 'Prepaid Wallet',
    to: '/buyer/wallet',
    icon: <Wallet className="w-4 h-4" />,
  },
  {
    label: 'Transactions',
    to: '/buyer/transactions',
    icon: <Receipt className="w-4 h-4" />,
  },
  {
    label: 'Invoices & Payments',
    to: '/buyer/invoices',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    label: 'Mandi Prices',
    to: '/buyer/market',
    icon: <TrendingUp className="w-4 h-4" />,
    matchPaths: ['/market'],
  },
  {
    label: 'Market Intelligence',
    to: '/buyer/market-intelligence',
    icon: <Brain className="w-4 h-4" />,
  },
  {
    label: 'Equipment Shop',
    to: '/buyer/equipment',
    icon: <ShoppingBag className="w-4 h-4" />,
    matchPaths: ['/equipment'],
  },
  {
    label: 'Profile & Settings',
    to: '/buyer/profile',
    icon: <Settings className="w-4 h-4" />,
    matchPaths: ['/profile'],
  },
  {
    label: 'Help & Support',
    to: '/buyer/support',
    icon: <HelpCircle className="w-4 h-4" />,
    matchPaths: ['/contact'],
  },
];

export const ADMIN_NAV_ITEMS: SidebarNavItem[] = [
  {
    label: 'Overview',
    to: '/admin/dashboard',
    icon: <LayoutDashboard className="w-4 h-4" />,
    exact: true,
  },
  {
    label: 'User Management',
    to: '/admin/dashboard?tab=users',
    icon: <Users className="w-4 h-4" />,
  },
  {
    label: 'Analytics & Reports',
    to: '/admin/dashboard?tab=analytics',
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    label: 'Audit Logs',
    to: '/admin/dashboard?tab=audit',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
  {
    label: 'Transactions',
    to: '/admin/transactions',
    icon: <Receipt className="w-4 h-4" />,
  },
  {
    label: 'Transaction Management',
    to: '/admin/invoices',
    icon: <FileText className="w-4 h-4" />,
  },
  {
    label: 'Reports & Analytics',
    to: '/admin/reports',
    icon: <BarChart3 className="w-4 h-4" />,
  },
  {
    label: 'Live Marketplace',
    to: '/admin/marketplace',
    icon: <Store className="w-4 h-4" />,
    matchPaths: ['/buyer/marketplace'],
  },
  {
    label: 'Mandi Prices',
    to: '/admin/market',
    icon: <TrendingUp className="w-4 h-4" />,
    matchPaths: ['/market'],
  },
  {
    label: 'Market Intelligence',
    to: '/admin/market-intelligence',
    icon: <Brain className="w-4 h-4" />,
  },
  {
    label: 'Manage Equipment',
    to: '/admin/equipment-manage',
    icon: <ShoppingBag className="w-4 h-4" />,
  },
  {
    label: 'Profile & Settings',
    to: '/admin/profile',
    icon: <Settings className="w-4 h-4" />,
    matchPaths: ['/profile'],
  },
];

const NAV_LABEL_KEY_MAP: Record<string, string> = {
  Dashboard: 'dashboard',
  Overview: 'overview',
  'Post Harvest': 'postHarvest',
  'Live Marketplace': 'liveMarketplace',
  'Sales & Rewards': 'salesRewards',
  Transactions: 'transactions',
  'Mandi Prices': 'mandiPrices',
  'Market Intelligence': 'marketIntel',
  'Equipment Shop': 'equipment',
  'Manage Equipment': 'manageEquipment',
  'Profile & Settings': 'profileSettings',
  'Help & Support': 'helpSupport',
  'Prepaid Wallet': 'prepaidWallet',
  'User Management': 'userManagement',
  'Analytics & Reports': 'analyticsReports',
  'Audit Logs': 'auditLogs',
};

function useTranslatedNavItems(items: SidebarNavItem[]): SidebarNavItem[] {
  const { t } = useLanguage();
  return items.map((item) => ({
    ...item,
    label: NAV_LABEL_KEY_MAP[item.label] ? t(NAV_LABEL_KEY_MAP[item.label]) : item.label,
  }));
}

export function FarmerDashboardLayout({ children }: { children?: React.ReactNode }) {
  const navItems = useTranslatedNavItems(FARMER_NAV_ITEMS);
  return (
    <DashboardShell theme="green" navItems={navItems}>
      {children}
    </DashboardShell>
  );
}

export function BuyerDashboardLayout({ children }: { children?: React.ReactNode }) {
  const navItems = useTranslatedNavItems(BUYER_NAV_ITEMS);
  return (
    <DashboardShell theme="blue" navItems={navItems}>
      {children}
    </DashboardShell>
  );
}

export function AdminDashboardLayout({ children }: { children?: React.ReactNode }) {
  const navItems = useTranslatedNavItems(ADMIN_NAV_ITEMS);
  return (
    <DashboardShell theme="purple" navItems={navItems}>
      {children}
    </DashboardShell>
  );
}

/**
 * Wraps shared routes (/buyer/marketplace, /market, /equipment, /profile, /contact)
 * in the logged-in user's persistent role dashboard sidebar, or falls back to
 * the public Navbar + Footer for unauthenticated guests.
 */
export function RoleAwareLayout({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  if (user?.role === 'farmer') {
    return <FarmerDashboardLayout>{children}</FarmerDashboardLayout>;
  }
  if (user?.role === 'buyer') {
    return <BuyerDashboardLayout>{children}</BuyerDashboardLayout>;
  }
  if (user?.role === 'admin') {
    return <AdminDashboardLayout>{children}</AdminDashboardLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
