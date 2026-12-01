import { useEffect, useState, useCallback } from 'react';
import { api } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { InvoiceModal, InvoiceRecord, downloadInvoicePdfById } from '../../components/invoices/InvoiceModal';
import {
  FileText,
  Download,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  AlertCircle,
  IndianRupee,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

export function InvoicesAndPayments() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('all');
  const [transactionStatus, setTransactionStatus] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceRecord | null>(null);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string | number> = { page, limit: 12 };
      if (search.trim()) params.search = search.trim();
      if (paymentStatus !== 'all') params.paymentStatus = paymentStatus;
      if (transactionStatus !== 'all') params.transactionStatus = transactionStatus;
      if (dateFrom) params.dateFrom = dateFrom;
      if (dateTo) params.dateTo = dateTo;

      const res = await api.get('/invoices', { params });
      setInvoices(res.data.data.invoices || []);
      setTotalPages(res.data.data.pagination?.pages || 1);
      setTotalCount(res.data.data.pagination?.total || 0);
    } catch {
      setError('Could not load invoices and transaction records.');
    } finally {
      setLoading(false);
    }
  }, [page, search, paymentStatus, transactionStatus, dateFrom, dateTo]);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  const roleTitle =
    user?.role === 'buyer'
      ? 'Invoices & Payments'
      : user?.role === 'farmer'
      ? 'Sales & Transactions'
      : 'Transaction & Invoice Management';

  const roleSubtitle =
    user?.role === 'buyer'
      ? 'View all your crop purchases, payment statuses, and downloadable trade invoices.'
      : user?.role === 'farmer'
      ? 'Track your completed and pending crop sales, accepted bid prices, buyer details, and invoices.'
      : 'Monitor all platform transactions, invoice numbers, payment statuses, and order lifecycles.';

  const totalValue = invoices.reduce((s, inv) => s + inv.totalAmount, 0);
  const paidCount = invoices.filter((i) => i.paymentStatus === 'paid').length;
  const pendingCount = invoices.filter((i) => i.paymentStatus === 'pending').length;

  const handleQuickDownload = async (inv: InvoiceRecord) => {
    try {
      await downloadInvoicePdfById(inv._id, inv.invoiceNumber);
      toast.success(`Downloaded ${inv.invoiceNumber}.pdf`);
    } catch {
      toast.error('Failed to download PDF');
    }
  };

  const badgeClass = (status: string) => {
    if (status === 'paid' || status === 'completed') return 'bg-emerald-100 text-emerald-800';
    if (status === 'refunded') return 'bg-purple-100 text-purple-800';
    if (status === 'failed' || status === 'cancelled') return 'bg-red-100 text-red-800';
    return 'bg-amber-100 text-amber-800';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2.5">
            <FileText className="w-6 h-6 text-[#1B4332]" />
            {roleTitle}
          </h1>
          <p className="text-sm text-gray-600 mt-1">{roleSubtitle}</p>
        </div>
        <button
          type="button"
          onClick={fetchInvoices}
          className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-700 hover:bg-gray-50 flex items-center gap-2 self-start cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase">Total Records</p>
          <p className="text-2xl font-extrabold text-gray-900 mt-1">{totalCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
            <IndianRupee className="w-3.5 h-3.5" /> Page Volume
          </p>
          <p className="text-2xl font-extrabold text-[#1B4332] mt-1">₹{totalValue.toLocaleString('en-IN')}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Paid
          </p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{paidCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
          <p className="text-xs font-semibold text-gray-500 uppercase flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-600" /> Pending Payment
          </p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{pendingCount}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold text-gray-500 uppercase">
          <Filter className="w-3.5 h-3.5" /> Search & Filter
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Invoice #, Order ID, Crop, Farmer or Buyer..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </div>
          <select
            value={paymentStatus}
            onChange={(e) => {
              setPaymentStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="all">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From Date"
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => {
              setDateTo(e.target.value);
              setPage(1);
            }}
            aria-label="To Date"
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
          />
        </div>
        {user?.role === 'admin' && (
          <div className="flex flex-wrap gap-2 pt-1">
            {['all', 'payment_pending', 'order_confirmed', 'in_transit', 'delivered', 'completed', 'cancelled', 'refunded'].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setTransactionStatus(st);
                    setPage(1);
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer ${
                    transactionStatus === st
                      ? 'bg-purple-700 text-white border-purple-700'
                      : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {st === 'all' ? 'All Order Statuses' : st.replace(/_/g, ' ')}
                </button>
              )
            )}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">Loading invoices & transaction records...</div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-red-600 flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        ) : invoices.length === 0 ? (
          <div className="p-10 text-center text-sm text-gray-500">
            No invoices found matching your filters. Invoices are automatically generated when a farmer accepts a bid.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 text-xs uppercase border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Invoice / Order</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Crop & Qty</th>
                  <th className="px-4 py-3">Rate & Total</th>
                  <th className="px-4 py-3">{user?.role === 'farmer' ? 'Buyer' : user?.role === 'buyer' ? 'Farmer' : 'Parties'}</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {invoices.map((inv) => (
                  <tr key={inv._id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-900">{inv.invoiceNumber}</p>
                      <p className="text-xs text-gray-500">{inv.orderId}</p>
                      <p className="text-[11px] text-gray-400">{inv.transactionNumber}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                      {new Date(inv.invoiceDate).toLocaleDateString('en-IN', { dateStyle: 'medium' })}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{inv.itemDetails.cropName}</p>
                      <p className="text-xs text-gray-500">
                        {inv.itemDetails.quantity} {inv.itemDetails.unit} • Grade {inv.itemDetails.qualityGrade}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-900">₹{inv.totalAmount.toLocaleString('en-IN')}</p>
                      <p className="text-xs text-gray-500">
                        @ ₹{inv.itemDetails.pricePerUnit}/{inv.itemDetails.unit}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-700">
                      {user?.role === 'farmer' ? (
                        <>
                          <p className="font-semibold">{inv.buyerDetails.companyName || inv.buyerDetails.name}</p>
                          {inv.buyerDetails.address && <p className="text-gray-500">{inv.buyerDetails.address}</p>}
                        </>
                      ) : user?.role === 'buyer' ? (
                        <>
                          <p className="font-semibold">{inv.farmerDetails.name}</p>
                          <p className="text-gray-500">{inv.farmerDetails.state || 'India'}</p>
                        </>
                      ) : (
                        <>
                          <p>F: <strong>{inv.farmerDetails.name}</strong></p>
                          <p>B: <strong>{inv.buyerDetails.name}</strong></p>
                        </>
                      )}
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${badgeClass(inv.paymentStatus)}`}>
                        {inv.paymentStatus}
                      </span>
                      <p className="text-[11px] text-gray-500 uppercase">{inv.transactionStatus.replace(/_/g, ' ')}</p>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedInvoice(inv)}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickDownload(inv)}
                        className="px-2.5 py-1.5 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
            <span>
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border border-gray-200 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedInvoice && <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />}
    </div>
  );
}
