import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { Badge, Button, Loading } from '../../components/ui/UI';
import {
  Users,
  Package,
  Gavel,
  IndianRupee,
  ShieldCheck,
  Search,
  BarChart3,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';

export function AdminDashboard() {
  const { t, formatCurrency } = useLanguage();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'all';
  const [roleFilter, setRoleFilter] = useState('all');
  const [userSearch, setUserSearch] = useState('');
  const [logFilter, setLogFilter] = useState('');

  const { data: stats, isLoading } = useQuery<{
    totalUsers: number;
    totalFarmers: number;
    totalBuyers: number;
    activeListings: number;
    totalBids: number;
    totalTransactions: number;
    totalVolume: number;
  }>({
    queryKey: ['admin-stats'],
    queryFn: async () => (await api.get('/admin/stats')).data.data,
  });

  const { data: usersData } = useQuery<{
    users: Array<{ _id: string; name: string; phone: string; email?: string; role: string; isVerified: boolean; isActive: boolean }>;
  }>({
    queryKey: ['admin-users'],
    queryFn: async () => (await api.get('/admin/users?limit=50')).data.data,
  });

  const { data: logs = [], refetch: refetchLogs, isFetching: fetchingLogs } = useQuery<
    Array<{ _id: string; action: string; resource: string; createdAt: string; details?: Record<string, unknown>; userId?: { name: string; role: string } }>
  >({
    queryKey: ['admin-logs'],
    queryFn: async () => (await api.get('/admin/audit-logs')).data.data,
  });

  const handleToggleStatus = async (userId: string) => {
    try {
      await api.patch(`/admin/users/${userId}/status`, {});
      toast.success('User status updated');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      queryClient.invalidateQueries({ queryKey: ['admin-logs'] });
    } catch {
      toast.error('Action failed');
    }
  };

  const filteredUsers = (usersData?.users || []).filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const q = userSearch.trim().toLowerCase();
    const matchesQuery =
      !q || u.name.toLowerCase().includes(q) || u.phone.includes(q) || (u.email || '').toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  const chartData = [
    { metric: 'Farmers', count: stats?.totalFarmers ?? 0 },
    { metric: 'Buyers', count: stats?.totalBuyers ?? 0 },
    { metric: 'Active Crops', count: stats?.activeListings ?? 0 },
    { metric: 'Live Bids', count: stats?.totalBids ?? 0 },
    { metric: 'Sales', count: stats?.totalTransactions ?? 0 },
  ];

  if (isLoading) return <Loading text={t('loading')} />;

  const showAnalytics = activeTab === 'all' || activeTab === 'analytics';
  const showUsers = activeTab === 'all' || activeTab === 'users';
  const showAudit = activeTab === 'all' || activeTab === 'audit';

  return (
    <>
          {/* Hero Frosted Banner */}
          <div className="bg-purple-900/85 backdrop-blur-md border border-white/20 rounded-2xl p-6 sm:p-7 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold tracking-wider bg-white/15 text-purple-100 border border-white/20">
                ROLE-PROTECTED ADMIN CONTROL CENTER
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                {t('appName')} {t('dashboard')}
              </h1>
              <p className="text-sm text-purple-100/90 max-w-xl">
                Monitor platform-wide trading analytics, moderate users, oversee live auctions, and inspect immutable security audit logs.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link to="/admin/transactions">
                <Button className="bg-purple-500 hover:bg-purple-400 text-white font-bold shadow-md">
                  {t('transactions')} →
                </Button>
              </Link>
              <Link to="/admin/dashboard?tab=audit">
                <Button variant="outline" className="bg-white text-purple-900 border-white hover:bg-purple-50 shadow-sm">
                  <ShieldCheck className="w-4 h-4 text-purple-700" />
                  {logs.length} {t('auditLogs')}
                </Button>
              </Link>
            </div>
          </div>

          {/* 4 Glassmorphic Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('totalUsers')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{stats?.totalUsers ?? 0}</p>
                  <p className="text-xs text-purple-700 font-semibold mt-0.5">{stats?.totalFarmers ?? 0} Farmers • {stats?.totalBuyers ?? 0} Buyers</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>

            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('activeListings')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{stats?.activeListings ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Live crop auctions</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>

            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
                  <Gavel className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('totalLiveBids')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{stats?.totalBids ?? 0}</p>
                  <p className="text-xs text-gray-500 mt-0.5">Competitive offers</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>

            <div className="bg-white/92 backdrop-blur-md rounded-2xl p-5 shadow-md border border-white/70 flex items-start justify-between">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
                  <IndianRupee className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">{t('platformVolume')}</p>
                  <p className="text-2xl font-extrabold text-gray-900 mt-0.5">{formatCurrency(stats?.totalVolume ?? 0)}</p>
                  <p className="text-xs text-purple-700 font-semibold mt-0.5">{stats?.totalTransactions ?? 0} {t('transactions')}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-gray-400 mt-1" />
            </div>
          </div>

          {/* Analytics Chart */}
          {showAnalytics && (
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-5 sm:p-6 shadow-md border border-white/70 space-y-4">
              <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-purple-700" /> Live Platform Activity Overview
              </h2>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="metric" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#7C3AED" name="Count" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* User Management + Audit Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {showUsers && (
              <div className={`${showAudit ? 'lg:col-span-2' : 'lg:col-span-3'} bg-white/90 backdrop-blur-md rounded-2xl p-5 sm:p-6 shadow-md border border-white/70 space-y-4`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-extrabold text-gray-900">User &amp; Role Management</h2>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-2.5" />
                    <input
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search user..."
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-purple-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
                    />
                  </div>
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-purple-200 bg-white text-xs font-semibold"
                  >
                    <option value="all">All Roles</option>
                    <option value="farmer">Farmers</option>
                    <option value="buyer">Buyers</option>
                    <option value="admin">Admins</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto bg-white rounded-xl border border-purple-100 px-4">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase text-gray-500 border-b border-purple-100">
                    <tr>
                      <th className="py-3">Name</th>
                      <th className="py-3">Phone</th>
                      <th className="py-3">Role</th>
                      <th className="py-3">Status</th>
                      <th className="py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredUsers.map((u) => (
                      <tr key={u._id} className="hover:bg-purple-50/30">
                        <td className="py-3 font-semibold text-gray-900">{u.name}</td>
                        <td className="py-3 text-gray-600">{u.phone}</td>
                        <td className="py-3">
                          <Badge color={u.role === 'farmer' ? 'green' : u.role === 'buyer' ? 'blue' : 'purple'}>
                            {u.role.toUpperCase()}
                          </Badge>
                        </td>
                        <td className="py-3">
                          <Badge color={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Active' : 'Suspended'}</Badge>
                        </td>
                        <td className="py-3 text-right">
                          <Button size="sm" variant="outline" onClick={() => handleToggleStatus(u._id)}>
                            {u.isActive ? 'Suspend' : 'Activate'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            )}

            {showAudit && (
              <div className={`${showUsers ? '' : 'lg:col-span-3'} bg-white/90 backdrop-blur-md rounded-2xl p-5 sm:p-6 shadow-md border border-white/70 space-y-4`}>
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-purple-700" />
                    Audit Logs
                    <span className="ml-1 text-xs font-semibold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                      {logs.length}
                    </span>
                  </h2>
                  <div className="flex items-center gap-2">
                    {/* Search */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
                      <input
                        value={logFilter}
                        onChange={(e) => setLogFilter(e.target.value)}
                        placeholder="Filter logs…"
                        className="pl-8 pr-3 py-1.5 rounded-xl border border-purple-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-purple-400 w-36"
                      />
                    </div>
                    {/* Refresh */}
                    <button
                      onClick={() => refetchLogs()}
                      title="Refresh logs"
                      className="p-1.5 rounded-xl border border-purple-200 bg-white hover:bg-purple-50 transition"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-purple-600 ${fetchingLogs ? 'animate-spin' : ''}`} />
                    </button>
                  </div>
                </div>

                {/* Log list */}
                {(() => {
                  const q = logFilter.trim().toLowerCase();
                  const filtered = q
                    ? logs.filter(
                        (l) =>
                          l.action.toLowerCase().includes(q) ||
                          l.resource.toLowerCase().includes(q) ||
                          (l.userId?.name || '').toLowerCase().includes(q) ||
                          (l.userId?.role || '').toLowerCase().includes(q),
                      )
                    : logs;

                  if (filtered.length === 0) {
                    return (
                      <div className="text-center py-8 text-gray-400 text-sm">
                        {q ? `No logs match "${logFilter}"` : 'No audit events logged yet. Login or register to generate events.'}
                      </div>
                    );
                  }

                  const actionColor: Record<string, string> = {
                    ADMIN_LOGIN: 'text-purple-700',
                    USER_LOGIN: 'text-blue-600',
                    USER_REGISTERED: 'text-green-600',
                    USER_STATUS_TOGGLED: 'text-orange-600',
                    USER_VERIFIED: 'text-teal-600',
                  };

                  const resourceBg: Record<string, string> = {
                    User: 'bg-purple-100 text-purple-700',
                    Transaction: 'bg-blue-100 text-blue-700',
                    Listing: 'bg-green-100 text-green-700',
                  };

                  return (
                    <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                      {filtered.slice(0, 25).map((log) => (
                        <div
                          key={log._id}
                          className="bg-white rounded-xl px-3 py-2.5 text-xs border border-purple-100 flex items-start gap-3 hover:bg-purple-50/40 transition"
                        >
                          <ShieldCheck className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`font-bold ${actionColor[log.action] ?? 'text-gray-800'}`}>
                                {log.action.replace(/_/g, ' ')}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${resourceBg[log.resource] ?? 'bg-gray-100 text-gray-600'}`}
                              >
                                {log.resource}
                              </span>
                            </div>
                            <p className="text-gray-500 mt-0.5 truncate">
                              {log.userId?.name ? (
                                <>
                                  <span className="font-medium text-gray-700">{log.userId.name}</span>
                                  <span className="mx-1">·</span>
                                  <span className="capitalize">{log.userId.role}</span>
                                  <span className="mx-1">·</span>
                                </>
                              ) : (
                                <span className="mr-1">System ·</span>
                              )}
                              {new Date(log.createdAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                      ))}
                      {filtered.length > 25 && (
                        <p className="text-center text-xs text-gray-400 py-1">
                          Showing 25 of {filtered.length} events
                        </p>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}
          </div>
    </>
  );
}
