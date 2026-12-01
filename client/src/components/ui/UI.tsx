import React from 'react';
import { Loader2, Inbox, AlertTriangle } from 'lucide-react';

export type RoleTheme = 'green' | 'blue' | 'purple';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'blue' | 'purple' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}) {
  const variants = {
    primary: 'bg-[#1B4332] text-white hover:bg-[#2D6A4F] shadow-sm',
    secondary: 'bg-[#40916C] text-white hover:bg-[#2D6A4F] shadow-sm',
    blue: 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm',
    purple: 'bg-purple-600 text-white hover:bg-purple-700 shadow-sm',
    outline: 'border border-gray-300 bg-white text-gray-800 hover:bg-gray-50',
    danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
    ghost: 'text-gray-700 hover:bg-gray-100',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs sm:text-sm rounded-lg',
    md: 'px-5 py-2.5 text-sm rounded-xl',
    lg: 'px-6 py-3.5 text-base rounded-xl',
  };

  return (
    <button
      disabled={loading || props.disabled}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Card({
  children,
  className = '',
  accent,
}: {
  children: React.ReactNode;
  className?: string;
  accent?: RoleTheme;
}) {
  const accentBorder =
    accent === 'green'
      ? 'border-green-200'
      : accent === 'blue'
      ? 'border-blue-200'
      : accent === 'purple'
      ? 'border-purple-200'
      : 'border-gray-100';

  return (
    <div className={`bg-white rounded-2xl shadow-sm border ${accentBorder} p-6 transition-all duration-200 ${className}`}>
      {children}
    </div>
  );
}

export function Badge({
  children,
  color = 'green',
}: {
  children: React.ReactNode;
  color?: 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'gray';
}) {
  const colors = {
    green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    red: 'bg-red-50 text-red-700 border-red-200',
    blue: 'bg-blue-50 text-blue-700 border-blue-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    gray: 'bg-gray-100 text-gray-700 border-gray-200',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colors[color]}`}>
      {children}
    </span>
  );
}

export function StatCard({
  label,
  value,
  icon,
  subtext,
  theme = 'green',
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  subtext?: string;
  theme?: RoleTheme;
}) {
  const themeMap = {
    green: {
      border: 'border-green-200 hover:border-green-300',
      iconBg: 'bg-green-100 text-green-800',
      sub: 'text-emerald-700',
    },
    blue: {
      border: 'border-blue-200 hover:border-blue-300',
      iconBg: 'bg-blue-100 text-blue-700',
      sub: 'text-blue-700',
    },
    purple: {
      border: 'border-purple-200 hover:border-purple-300',
      iconBg: 'bg-purple-100 text-purple-700',
      sub: 'text-purple-700',
    },
  }[theme];

  return (
    <Card className={`flex items-start justify-between border-2 ${themeMap.border} hover:shadow-md`}>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{label}</p>
        <p className="text-2xl sm:text-3xl font-extrabold text-gray-900 mt-1.5">{value}</p>
        {subtext && <p className={`text-xs mt-1.5 font-semibold ${themeMap.sub}`}>{subtext}</p>}
      </div>
      <div className={`p-3 rounded-xl ${themeMap.iconBg}`}>{icon}</div>
    </Card>
  );
}

export function PageBanner({
  title,
  subtitle,
  badge,
  theme = 'green',
  actions,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  theme?: RoleTheme;
  actions?: React.ReactNode;
}) {
  const bannerClasses = {
    green: 'bg-gradient-to-r from-[#1B4332] via-[#2D6A4F] to-[#1B4332] border-green-700',
    blue: 'bg-gradient-to-r from-blue-900 via-blue-700 to-blue-800 border-blue-700',
    purple: 'bg-gradient-to-r from-purple-900 via-purple-700 to-purple-800 border-purple-700',
  }[theme];

  return (
    <div className={`${bannerClasses} rounded-2xl p-6 sm:p-8 text-white shadow-md border flex flex-col lg:flex-row lg:items-center justify-between gap-6`}>
      <div className="space-y-2">
        {badge && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-white/15 text-white border border-white/20">
            {badge}
          </span>
        )}
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-sm sm:text-base text-white/85 max-w-2xl">{subtitle}</p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3 shrink-0">{actions}</div>}
    </div>
  );
}

export function Loading({ text = 'Loading...' }: { text?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-gray-500">
      <div className="p-4 rounded-2xl bg-white shadow-sm border border-green-100 flex flex-col items-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#1B4332] mb-3" />
        <p className="text-sm font-semibold text-gray-700">{text}</p>
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center bg-white rounded-2xl border-2 border-dashed border-gray-200 p-8">
      <div className="p-3.5 rounded-2xl bg-emerald-50 text-[#1B4332] mb-3">
        <Inbox className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-gray-900">{title}</h3>
      <p className="text-sm text-gray-500 mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load data',
  description = 'Please check your connection and try again.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center bg-red-50/60 rounded-2xl border border-red-200 p-8">
      <div className="p-3 rounded-2xl bg-red-100 text-red-600 mb-3">
        <AlertTriangle className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-red-900">{title}</h3>
      <p className="text-sm text-red-700 mt-1 max-w-md">{description}</p>
      {onRetry && (
        <Button variant="danger" size="sm" className="mt-4" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}
