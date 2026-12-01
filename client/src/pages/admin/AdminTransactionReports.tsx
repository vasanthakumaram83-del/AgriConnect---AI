import { useEffect, useState, useCallback } from 'react';
import { api } from '../../config/api';
import { CROP_CATEGORIES } from '../../config/constants';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  FileSpreadsheet,
  FileText,
  Download,
  BarChart3,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ReportResponse {
  generatedAt: string;
  dateRangeLabel: string;
  summary: {
    totalCount: number;
    totalValue: number;
    paidValue: number;
    completedCount: number;
    pendingCount: number;
    cancelledCount: number;
    paidCount: number;
    unpaidCount: number;
  };
  dateSeries: Array<{ date: string; count: number; value: number }>;
  cropDistribution: Array<{ crop: string; count: number; value: number; quantity: number }>;
  paymentDistribution: Array<{ status: string; count: number; value: number }>;
  rows: Array<{
    transactionId: string;
    orderId: string;
    invoiceNumber: string;
    date: string;
    crop: string;
    quantity: number;
    unit: string;
    totalAmount: number;
    paymentStatus: string;
    orderStatus: string;
    farmerName: string;
    buyerName: string;
  }>;
}

const PIE_COLORS = ['#059669', '#D97706', '#7C3AED', '#DC2626', '#2563EB'];

export function AdminTransactionReports() {
  const [preset, setPreset] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [crop, setCrop] = useState('all');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [orderStatus, setOrderStatus] = useState('all');
  const [report, setReport] = useState<ReportResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);
  const [error, setError] = useState('');

  const buildParams = useCallback(() => {
    const params: Record<string, string> = { preset };
    if (preset === 'custom') {
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;
    }
    if (crop !== 'all') params.crop = crop;
    if (paymentStatus !== 'all') params.paymentStatus = paymentStatus;
    if (orderStatus !== 'all') params.orderStatus = orderStatus;
    return params;
  }, [preset, dateFrom, dateTo, crop, paymentStatus, orderStatus]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/invoices/admin/reports', { params: buildParams() });
      setReport(res.data.data);
    } catch {
      setError('Failed to generate transaction report.');
    } finally {
      setLoading(false);
    }
  }, [buildParams]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExport = async (format: 'pdf' | 'xlsx' | 'csv') => {
    setExporting(format);
    try {
      const res = await api.get('/invoices/admin/reports/export', {
        params: { ...buildParams(), format },
        responseType: 'blob',
      });
      const ext = format;
      const mime =
        format === 'pdf'
          ? 'application/pdf'
          : format === 'xlsx'
          ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
          : 'text/csv';
      const url = window.URL.createObjectURL(new Blob([res.data], { type: mime }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `AgriConnect-Report-${new Date().toISOString().slice(0, 10)}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`Exported ${format.toUpperCase()} report!`);
    } catch {
      toast.error(`Failed to export ${format.toUpperCase()} report`);
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-purple-700" />
            Automated Transaction Reports & Analytics
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Real-time database analytics across all crop trades, payments, and invoices.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!!exporting}
            onClick={() => handleExport('pdf')}
            className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-4 h-4" /> {exporting === 'pdf' ? 'Exporting...' : 'Download PDF'}
          </button>
          <button
            type="button"
            disabled={!!exporting}
            onClick={() => handleExport('xlsx')}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" /> {exporting === 'xlsx' ? 'Exporting...' : 'Download Excel'}
          </button>
          <button
            type="button"
            disabled={!!exporting}
            onClick={() => handleExport('csv')}
            className="px-3.5 py-2 rounded-xl bg-gray-800 text-white text-xs font-bold hover:bg-gray-900 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" /> {exporting === 'csv' ? 'Exporting...' : 'Download CSV'}
          </button>
          <button
            type="button"
            onClick={fetchReport}
            className="px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: 'All Time' },
            { id: 'today', label: 'Today' },
            { id: 'last7days', label: 'Last 7 Days' },
            { id: 'this_month', label: 'This Month' },
            { id: 'last_month', label: 'Last Month' },
            { id: 'custom', label: 'Custom Range' },
          ].map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPreset(p.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                preset === p.id
                  ? 'bg-purple-700 text-white border-purple-700'
                  : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {preset === 'custom' && (
            <>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                aria-label="Custom Start Date"
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
              />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                aria-label="Custom End Date"
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
              />
            </>
          )}
          <select
            value={crop}
            onChange={(e) => setCrop(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="all">All Crops</option>
            {CROP_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="all">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          <select
            value={orderStatus}
            onChange={(e) => setOrderStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="all">All Transaction Statuses</option>
            <option value="payment_pending">Payment Pending</option>
            <option value="order_confirmed">Order Confirmed</option>
            <option value="in_transit">In Transit</option>
            <option value="delivered">Delivered</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-sm text-gray-500">
          Calculating real-time transaction report...
        </div>
      ) : error || !report ? (
        <div className="bg-white rounded-2xl border border-red-200 p-8 text-center text-sm text-red-600 flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4" /> {error || 'Unable to load report'}
        </div>
      ) : (
        <>
          {/* Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <p className="text-xs font-semibold text-gray-500 uppercase">Total Transactions</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{report.summary.totalCount}</p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <p className="text-xs font-semibold text-gray-500 uppercase">Total Value</p>
              <p className="text-2xl font-extrabold text-purple-700 mt-1">
                ₹{report.summary.totalValue.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <p className="text-xs font-semibold text-gray-500 uppercase">Completed / Pending / Cancelled</p>
              <p className="text-lg font-extrabold text-gray-900 mt-1">
                <span className="text-emerald-700">{report.summary.completedCount}</span> /{' '}
                <span className="text-amber-700">{report.summary.pendingCount}</span> /{' '}
                <span className="text-red-700">{report.summary.cancelledCount}</span>
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
              <p className="text-xs font-semibold text-gray-500 uppercase">Paid vs Unpaid</p>
              <p className="text-lg font-extrabold text-gray-900 mt-1">
                <span className="text-emerald-700">{report.summary.paidCount} Paid</span> /{' '}
                <span className="text-amber-700">{report.summary.unpaidCount} Unpaid</span>
              </p>
            </div>
          </div>

          {/* Visual Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-gray-800 mb-4">Transaction Volume Over Time</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.dateSeries}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Transactions" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-gray-800 mb-4">Sales Value Over Time (₹)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={report.dateSeries}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="value" name="Sales Value (₹)" stroke="#1B4332" fill="#D8F3DC" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-gray-800 mb-4">Crop-Wise Transaction Distribution (₹)</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.cropDistribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="crop" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="value" name="Sales Value (₹)" fill="#2D6A4F" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs">
              <h3 className="text-sm font-bold text-gray-800 mb-4">Payment Status Distribution</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={report.paymentDistribution}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {report.paymentDistribution.map((_entry, index) => (
                        <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Crop Summary & Recent Rows */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-800">
                Filtered Transactions ({report.rows.length}) — {report.dateRangeLabel}
              </h3>
            </div>
            {report.rows.length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-500">No transactions match the selected filters.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-gray-50 text-gray-600 text-xs uppercase border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3">Order / Invoice</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Crop</th>
                      <th className="px-4 py-3">Farmer → Buyer</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Payment / Order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {report.rows.slice(0, 25).map((r) => (
                      <tr key={r.transactionId} className="hover:bg-gray-50/70">
                        <td className="px-4 py-3">
                          <p className="font-bold text-gray-900">{r.orderId}</p>
                          <p className="text-xs text-purple-700 font-semibold">{r.invoiceNumber}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-600">
                          {new Date(r.date).toLocaleDateString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-semibold text-gray-900">{r.crop}</p>
                          <p className="text-gray-500">
                            {r.quantity} {r.unit}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-700">
                          {r.farmerName} → {r.buyerName}
                        </td>
                        <td className="px-4 py-3 font-bold text-gray-900">
                          ₹{r.totalAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3 text-xs uppercase">
                          <span className="font-bold text-gray-800">{r.paymentStatus}</span> •{' '}
                          <span className="text-gray-500">{r.orderStatus.replace(/_/g, ' ')}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
