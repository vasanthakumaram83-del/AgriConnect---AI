import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Transaction } from '../../types';
import { Badge, Button, Loading } from '../../components/ui/UI';
import {
  Receipt,
  Search,
  Download,
  Eye,
  CreditCard,
  Wallet as WalletIcon,
  Truck,
  CheckCircle2,
  X,
  ShieldCheck,
  AlertTriangle,
  Clock,
  FileSpreadsheet,
  Printer,
  Package,
  BadgeCheck,
  PartyPopper,
} from 'lucide-react';
import toast from 'react-hot-toast';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

interface TransactionListMeta {
  pagination: { page: number; limit: number; total: number; totalPages: number };
  summary: {
    totalCount: number;
    pendingPaymentCount: number;
    paidCount: number;
    completedCount: number;
    settledCount: number;
    settlementIssueCount: number;
    totalVolume: number;
    totalFarmerEarnings: number;
  };
}

function statusBadgeColor(status: string): 'green' | 'blue' | 'purple' | 'amber' | 'red' | 'gray' {
  if (['paid', 'completed', 'delivered', 'settled', 'order_confirmed'].includes(status)) return 'green';
  if (['ready_for_pickup', 'in_transit', 'processing'].includes(status)) return 'blue';
  if (['pending', 'payment_pending', 'bid_accepted'].includes(status)) return 'amber';
  if (['failed', 'cancelled', 'refunded'].includes(status)) return 'red';
  return 'gray';
}

function formatLabel(val?: string) {
  if (!val) return '—';
  return val.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

interface ReceiptDto {
  receiptNumber: string;
  orderId: string;
  transactionNumber: string;
  issuedAt: string;
  cropName: string;
  cropCategory: string;
  quantity: number;
  unit: string;
  agreedPrice: number;
  totalAmount: number;
  platformFee: number;
  farmerAmount: number;
  paymentMethod: string;
  paymentReference: string;
  paymentStatus: string;
  orderStatus: string;
  settlementStatus: string;
  farmer: { name: string; phone: string };
  buyer: { name: string; phone: string };
}

interface EquipmentOrderDto {
  _id: string;
  trackingNumber: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  totalAmount: number;
  rewardPointsUsed: number;
  rewardDiscount: number;
  finalAmount: number;
  shippingAddress: string;
  status: string;
  paymentStatus: string;
  createdAt: string;
}

const TRACKING_STEPS = [
  { key: 'bid_accepted', label: 'Bid Accepted' },
  { key: 'payment_completed', label: 'Payment Verified' },
  { key: 'ready_for_pickup', label: 'Ready for Pickup' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'settled', label: 'Settled' },
  { key: 'completed', label: 'Completed' },
];

function getStepIndex(tx: Transaction): number {
  if (tx.orderStatus === 'completed') return 6;
  if (tx.settlementStatus === 'settled') return 5;
  if (tx.deliveryStatus === 'delivered') return 4;
  if (tx.deliveryStatus === 'in_transit' || tx.orderStatus === 'in_transit') return 3;
  if (tx.deliveryStatus === 'ready_for_pickup' || tx.orderStatus === 'ready_for_pickup') return 2;
  if (tx.paymentStatus === 'paid') return 1;
  return 0;
}

export function TransactionHistory() {
  const { user } = useAuth();
  const { t, formatCurrency, formatDate } = useLanguage();
  const queryClient = useQueryClient();
  const isAdmin = user?.role === 'admin';
  const isFarmer = user?.role === 'farmer';
  const isBuyer = user?.role === 'buyer';

  const [activeSection, setActiveSection] = useState<'crops' | 'equipment'>('crops');
  const [search, setSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all');
  const [settlementFilter, setSettlementFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);

  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [receiptModal, setReceiptModal] = useState<ReceiptDto | null>(null);
  const [payModalTx, setPayModalTx] = useState<Transaction | null>(null);
  const [settlementModalTx, setSettlementModalTx] = useState<Transaction | null>(null);
  const [settlementForm, setSettlementForm] = useState({
    settlementStatus: 'settled',
    settlementReference: '',
    settlementNotes: '',
  });
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [confirmCompletionTx, setConfirmCompletionTx] = useState<Transaction | null>(null);

  const { data: equipmentOrders = [] } = useQuery<EquipmentOrderDto[]>({
    queryKey: ['my-equipment-orders'],
    queryFn: async () => (await api.get('/equipment/orders/my-orders')).data.data,
    enabled: Boolean(user && !isAdmin),
  });

  const { data, isLoading } = useQuery<{ transactions: Transaction[]; meta: TransactionListMeta }>({
    queryKey: [
      'transactions-history',
      user?.role,
      search,
      orderStatusFilter,
      paymentStatusFilter,
      settlementFilter,
      dateFrom,
      dateTo,
      page,
    ],
    queryFn: async () => {
      const endpoint = isAdmin ? '/transactions/admin' : '/transactions';
      const res = await api.get(endpoint, {
        params: {
          search: search || undefined,
          orderStatus: orderStatusFilter !== 'all' ? orderStatusFilter : undefined,
          paymentStatus: paymentStatusFilter !== 'all' ? paymentStatusFilter : undefined,
          settlementStatus: settlementFilter !== 'all' ? settlementFilter : undefined,
          dateFrom: dateFrom || undefined,
          dateTo: dateTo || undefined,
          page,
          limit: 12,
        },
      });
      if (isAdmin) {
        return {
          transactions: res.data.data.transactions,
          meta: { pagination: res.data.data.pagination, summary: res.data.data.summary },
        };
      }
      return { transactions: res.data.data, meta: res.data.meta };
    },
  });

  const transactions = data?.transactions || [];
  const meta = data?.meta;

  const invalidateTx = () => {
    queryClient.invalidateQueries({ queryKey: ['transactions-history'] });
    queryClient.invalidateQueries({ queryKey: ['my-transactions'] });
    queryClient.invalidateQueries({ queryKey: ['wallet'] });
    queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
  };

  const walletPayMut = useMutation({
    mutationFn: async (txId: string) => api.post(`/transactions/${txId}/pay`),
    onSuccess: () => {
      toast.success(t('txPaymentVerified'));
      setPayModalTx(null);
      invalidateTx();
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || t('txPaymentFailed');
      toast.error(msg);
    },
  });

  const deliveryMut = useMutation({
    mutationFn: async ({ txId, status, notes }: { txId: string; status: string; notes?: string }) =>
      api.patch(`/transactions/${txId}/delivery-status`, { status, notes }),
    onSuccess: () => {
      toast.success(t('txStatusUpdated'));
      invalidateTx();
      setSelectedTx(null);
    },
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || t('actionFailed');
      toast.error(msg);
    },
  });

  const settlementMut = useMutation({
    mutationFn: async ({
      txId,
      payload,
    }: {
      txId: string;
      payload: { settlementStatus: string; settlementReference: string; settlementNotes: string };
    }) => api.patch(`/transactions/${txId}/settlement`, payload),
    onSuccess: () => {
      toast.success(t('txSettlementUpdated'));
      setSettlementModalTx(null);
      invalidateTx();
    },
    onError: () => toast.error(t('actionFailed')),
  });

  const confirmCompleteMut = useMutation({
    mutationFn: async (txId: string) =>
      api.patch(`/transactions/${txId}/delivery-status`, {
        status: 'completed',
        notes: 'Order confirmed as completed by farmer after settlement',
      }),
    onSuccess: () => {
      toast.success('🎉 Order marked as completed! Great job, farmer!');
      setConfirmCompletionTx(null);
      invalidateTx();
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Failed to mark order as completed. Please try again.';
      toast.error(msg);
      setConfirmCompletionTx(null);
    },
  });

  const handleRazorpayPay = async (tx: Transaction) => {
    setPayingOrderId(tx._id);
    try {
      const orderRes = await api.post(`/transactions/${tx._id}/payment-order`);
      const order = orderRes.data.data as {
        orderId: string;
        amount: number;
        amountRupees: number;
        keyId: string;
        isSimulated: boolean;
      };

      if (order.isSimulated) {
        await api.post(`/transactions/${tx._id}/verify-payment`, {
          razorpay_order_id: order.orderId,
          razorpay_payment_id: `pay_sim_${Date.now()}`,
          razorpay_signature: 'sandbox_verified_signature',
        });
        toast.success(t('txPaymentVerified'));
        setPayModalTx(null);
        invalidateTx();
        return;
      }

      if (!window.Razorpay) {
        toast.error('Razorpay SDK not loaded');
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: 'INR',
        name: 'AgriConnect AI',
        description: `Order ${tx.orderId} — ${tx.productId?.title || 'Produce'}`,
        order_id: order.orderId,
        handler: async (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            await api.post(`/transactions/${tx._id}/verify-payment`, resp);
            toast.success(t('txPaymentVerified'));
            setPayModalTx(null);
            invalidateTx();
          } catch {
            toast.error(t('txPaymentFailed'));
          }
        },
        modal: {
          ondismiss: async () => {
            await api.post(`/transactions/${tx._id}/payment-failed`, {
              orderId: order.orderId,
              reason: 'Checkout dismissed by buyer',
            }).catch(() => undefined);
            invalidateTx();
          },
        },
      });
      rzp.open();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || t('txPaymentFailed');
      toast.error(msg);
    } finally {
      setPayingOrderId(null);
    }
  };

  const handleOpenDigitalReceipt = async (tx: Transaction) => {
    try {
      const res = await api.get(`/transactions/${tx._id}/receipt`);
      setReceiptModal(res.data.data);
    } catch {
      toast.error(t('txReceiptUnavailable'));
    }
  };

  const handleDownloadReceipt = async (tx: Transaction) => {
    try {
      const res = await api.get(`/transactions/${tx._id}/receipt`);
      const r = res.data.data;
      const content = [
        '==================================================',
        '           AGRICONNECT AI PAYMENT RECEIPT         ',
        '==================================================',
        `Receipt No      : ${r.receiptNumber}`,
        `Order ID        : ${r.orderId}`,
        `Transaction No  : ${r.transactionNumber}`,
        `Date            : ${new Date(r.issuedAt).toLocaleString('en-IN')}`,
        '--------------------------------------------------',
        `Crop            : ${r.cropName} (${r.cropCategory})`,
        `Quantity        : ${r.quantity} ${r.unit}`,
        `Agreed Price    : Rs ${r.agreedPrice}/${r.unit}`,
        `Total Amount    : Rs ${r.totalAmount}`,
        `Platform Fee    : Rs ${r.platformFee}`,
        `Farmer Net      : Rs ${r.farmerAmount}`,
        '--------------------------------------------------',
        `Payment Method  : ${r.paymentMethod}`,
        `Payment Ref     : ${r.paymentReference}`,
        `Payment Status  : ${r.paymentStatus.toUpperCase()}`,
        `Order Status    : ${r.orderStatus.toUpperCase()}`,
        `Settlement      : ${r.settlementStatus.toUpperCase()}`,
        '--------------------------------------------------',
        `Farmer          : ${r.farmer.name} (${r.farmer.phone})`,
        `Buyer           : ${r.buyer.name} (${r.buyer.phone})`,
        '==================================================',
      ].join('\n');

      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${r.receiptNumber || r.orderId}.txt`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t('txReceiptDownloaded'));
    } catch {
      toast.error(t('txReceiptUnavailable'));
    }
  };

  const handleExportCsv = () => {
    if (!transactions.length) return;
    const headers = [
      'Order ID',
      'Transaction No',
      'Crop',
      'Farmer',
      'Buyer',
      'Quantity',
      'Agreed Price',
      'Total Amount',
      'Payment Status',
      'Order Status',
      'Delivery Status',
      'Settlement Status',
      'Date',
    ];
    const rows = transactions.map((tx) => [
      tx.orderId || tx._id,
      tx.transactionNumber || '',
      tx.productId?.title || '',
      tx.farmerId?.name || '',
      tx.buyerId?.name || '',
      `${tx.quantity} ${tx.productId?.quantityUnit || 'kg'}`,
      tx.agreedPrice,
      tx.totalAmount,
      tx.paymentStatus,
      tx.orderStatus,
      tx.deliveryStatus,
      tx.settlementStatus,
      new Date(tx.createdAt).toISOString(),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agriconnect-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const themeBg = isAdmin ? 'bg-purple-900/85' : isBuyer ? 'bg-blue-900/85' : 'bg-green-900/85';

  return (
    <div className="space-y-5 pb-10">
      {/* Banner */}
      <div className={`${themeBg} backdrop-blur-md border border-white/20 rounded-2xl p-6 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4`}>
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-white/15 border border-white/20 mb-2">
            <Receipt className="w-3.5 h-3.5" /> {t('txPortalBadge')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{t('txTitle')}</h1>
          <p className="text-sm text-white/85 mt-1">{t('txSubtitle')}</p>
        </div>
        {isAdmin && (
          <Button variant="outline" className="bg-white text-purple-900 border-white hover:bg-purple-50" onClick={handleExportCsv}>
            <FileSpreadsheet className="w-4 h-4" /> {t('txExportCsv')}
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      {meta?.summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white/92 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70">
            <p className="text-xs font-bold uppercase text-gray-500">{t('txTotalOrders')}</p>
            <p className="text-2xl font-extrabold text-gray-900 mt-1">{meta.summary.totalCount}</p>
            <p className="text-xs text-gray-500 mt-0.5">{meta.summary.completedCount} {t('completed')}</p>
          </div>
          <div className="bg-white/92 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70">
            <p className="text-xs font-bold uppercase text-gray-500">{t('txPendingPayments')}</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{meta.summary.pendingPaymentCount}</p>
            <p className="text-xs text-gray-500 mt-0.5">{meta.summary.paidCount} {t('paid')}</p>
          </div>
          <div className="bg-white/92 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70">
            <p className="text-xs font-bold uppercase text-gray-500">
              {isFarmer ? t('txFarmerEarnings') : t('txTotalVolume')}
            </p>
            <p className="text-2xl font-extrabold text-green-700 mt-1">
              {formatCurrency(isFarmer ? meta.summary.totalFarmerEarnings : meta.summary.totalVolume)}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">{t('txVerifiedOnly')}</p>
          </div>
          <div className="bg-white/92 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70">
            <p className="text-xs font-bold uppercase text-gray-500">{t('txSettlements')}</p>
            <p className="text-2xl font-extrabold text-purple-700 mt-1">{meta.summary.settledCount}</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {meta.summary.settlementIssueCount > 0 ? (
                <span className="text-red-600 font-semibold">{meta.summary.settlementIssueCount} {t('txFailed')}</span>
              ) : (
                t('txSettledVerified')
              )}
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white/92 backdrop-blur-md rounded-2xl p-4 shadow-md border border-white/70 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder={t('txSearchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          </div>
          <select
            value={orderStatusFilter}
            onChange={(e) => { setOrderStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="all">{t('txAllStatuses')}</option>
            <option value="pending_payment">{t('txPendingPayment')}</option>
            <option value="order_confirmed">{t('txOrderConfirmed')}</option>
            <option value="in_progress">{t('txInProgress')}</option>
            <option value="ready_for_pickup">{t('txReadyForPickup')}</option>
            <option value="in_transit">{t('txInTransit')}</option>
            <option value="completed">{t('completed')}</option>
            <option value="cancelled">{t('cancelled')}</option>
            <option value="refunded">{t('refunded')}</option>
          </select>
          <select
            value={paymentStatusFilter}
            onChange={(e) => { setPaymentStatusFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="all">{t('txAllPayments')}</option>
            <option value="pending">{t('pending')}</option>
            <option value="paid">{t('paid')}</option>
            <option value="failed">{t('failed')}</option>
            <option value="refunded">{t('refunded')}</option>
          </select>
          <select
            value={settlementFilter}
            onChange={(e) => { setSettlementFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
          >
            <option value="all">{t('txAllSettlements')}</option>
            <option value="pending">{t('pending')}</option>
            <option value="processing">{t('processing')}</option>
            <option value="settled">{t('settled')}</option>
            <option value="failed">{t('failed')}</option>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold text-gray-500">{t('dateRange')}:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 rounded-lg border border-gray-200"
          />
          <span className="text-gray-400">→</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
            className="px-2.5 py-1.5 rounded-lg border border-gray-200"
          />
          {(search || orderStatusFilter !== 'all' || paymentStatusFilter !== 'all' || settlementFilter !== 'all' || dateFrom || dateTo) && (
            <button
              onClick={() => {
                setSearch('');
                setOrderStatusFilter('all');
                setPaymentStatusFilter('all');
                setSettlementFilter('all');
                setDateFrom('');
                setDateTo('');
                setPage(1);
              }}
              className="text-red-600 font-semibold hover:underline"
            >
              {t('clearFilters')}
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white/92 backdrop-blur-md rounded-2xl shadow-md border border-white/70 overflow-hidden">
        {isLoading ? (
          <div className="p-8"><Loading text={t('loading')} /></div>
        ) : transactions.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Receipt className="w-10 h-10 mx-auto mb-3 text-gray-300" />
            <p className="font-semibold">{t('txNoRecords')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-left">
              <thead className="bg-gray-50 text-gray-600 uppercase text-[11px] border-b border-gray-100">
                <tr>
                  <th className="px-4 py-3">{t('txOrderId')}</th>
                  <th className="px-4 py-3">{t('crop')}</th>
                  <th className="px-4 py-3">{isFarmer ? t('buyer') : isBuyer ? t('farmer') : t('parties')}</th>
                  <th className="px-4 py-3">{t('amount')}</th>
                  <th className="px-4 py-3">{t('payment')}</th>
                  <th className="px-4 py-3">{t('delivery')}</th>
                  <th className="px-4 py-3">{t('settlement')}</th>
                  <th className="px-4 py-3">{t('date')}</th>
                  <th className="px-4 py-3 text-right">{t('actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-gray-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-gray-900">{tx.orderId || `ORD-${tx._id.slice(-6).toUpperCase()}`}</p>
                      <p className="text-[11px] text-gray-400">{tx.transactionNumber || tx._id.slice(-8)}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-gray-900">{tx.productId?.title || 'Produce'}</p>
                      <p className="text-[11px] text-gray-500">
                        {tx.quantity} {tx.productId?.quantityUnit || 'kg'} @ {formatCurrency(tx.agreedPrice)}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {isAdmin ? (
                        <div>
                          <p className="font-semibold text-green-700">F: {tx.farmerId?.name}</p>
                          <p className="font-semibold text-blue-700">B: {tx.buyerId?.name}</p>
                        </div>
                      ) : isFarmer ? (
                        <div>
                          <p className="font-semibold text-gray-800">{tx.buyerId?.name}</p>
                          <p className="text-gray-400">{tx.buyerId?.phone}</p>
                        </div>
                      ) : (
                        <div>
                          <p className="font-semibold text-gray-800">{tx.farmerId?.name}</p>
                          <p className="text-gray-400">{tx.farmerId?.phone}</p>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 font-bold text-gray-900">
                      {formatCurrency(tx.totalAmount)}
                      {tx.paymentMethod && (
                        <p className="text-[10px] font-normal text-gray-400">{formatLabel(tx.paymentMethod)}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge color={statusBadgeColor(tx.paymentStatus)}>{formatLabel(tx.paymentStatus)}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge color={statusBadgeColor(tx.deliveryStatus || tx.orderStatus)}>
                        {formatLabel(tx.deliveryStatus || tx.orderStatus)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge color={statusBadgeColor(tx.settlementStatus || 'pending')}>
                        {formatLabel(tx.settlementStatus || 'pending')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">
                      {formatDate(tx.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {isBuyer && tx.paymentStatus !== 'paid' && tx.orderStatus !== 'cancelled' && tx.orderStatus !== 'refunded' && (
                          <Button size="sm" onClick={() => setPayModalTx(tx)}>
                            {t('payNow')}
                          </Button>
                        )}
                        {isBuyer && tx.paymentStatus === 'paid' && ['order_confirmed', 'ready_for_pickup', 'in_transit'].includes(tx.orderStatus) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deliveryMut.mutate({ txId: tx._id, status: 'delivered' })}
                          >
                            {t('confirmDelivery')}
                          </Button>
                        )}
                        {isFarmer && tx.paymentStatus === 'paid' && tx.orderStatus === 'order_confirmed' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deliveryMut.mutate({ txId: tx._id, status: 'ready_for_pickup' })}
                          >
                            {t('markReady')}
                          </Button>
                        )}
                        {isFarmer && tx.paymentStatus === 'paid' && tx.orderStatus === 'ready_for_pickup' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => deliveryMut.mutate({ txId: tx._id, status: 'in_transit' })}
                          >
                            {t('markInTransit')}
                          </Button>
                        )}
                        {isFarmer && tx.paymentStatus === 'paid' && tx.settlementStatus === 'settled' && tx.orderStatus !== 'completed' && tx.orderStatus !== 'cancelled' && tx.orderStatus !== 'refunded' && (
                          <button
                            onClick={() => setConfirmCompletionTx(tx)}
                            title="Confirm Order Completion"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-md hover:shadow-lg transition-all duration-150 border border-emerald-700"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Confirm Complete
                          </button>
                        )}
                        {isAdmin && tx.paymentStatus === 'paid' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSettlementModalTx(tx);
                              setSettlementForm({
                                settlementStatus: tx.settlementStatus || 'settled',
                                settlementReference: tx.settlementReference || '',
                                settlementNotes: tx.settlementNotes || '',
                              });
                            }}
                          >
                            {t('settlement')}
                          </Button>
                        )}
                        <button
                          onClick={() => setSelectedTx(tx)}
                          title={t('viewDetails')}
                          className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-100 text-gray-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {tx.paymentStatus === 'paid' && (
                          <>
                            <button
                              onClick={() => handleOpenDigitalReceipt(tx)}
                              title="Digital Receipt"
                              className="p-1.5 rounded-lg border border-gray-200 hover:bg-blue-50 text-blue-700"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDownloadReceipt(tx)}
                              title={t('downloadReceipt')}
                              className="p-1.5 rounded-lg border border-gray-200 hover:bg-green-50 text-green-700"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta?.pagination && meta.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-xs text-gray-500">
            <span>
              {t('page')} {meta.pagination.page} / {meta.pagination.totalPages} ({meta.pagination.total})
            </span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                {t('previous')}
              </Button>
              <Button size="sm" variant="outline" disabled={page >= meta.pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
                {t('next')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Pay Now Modal (Buyer) */}
      {payModalTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-gray-900">{t('completePayment')}</h3>
              <button onClick={() => setPayModalTx(null)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm space-y-1">
              <p className="font-bold text-blue-900">{payModalTx.productId?.title}</p>
              <p className="text-blue-700 text-xs">{t('txOrderId')}: {payModalTx.orderId}</p>
              <p className="text-blue-700 text-xs">
                {payModalTx.quantity} {payModalTx.productId?.quantityUnit || 'kg'} × {formatCurrency(payModalTx.agreedPrice)}
              </p>
              <p className="text-xl font-extrabold text-blue-900 pt-1">{formatCurrency(payModalTx.totalAmount)}</p>
            </div>
            <div className="space-y-2.5">
              <Button
                className="w-full"
                loading={walletPayMut.isPending}
                onClick={() => walletPayMut.mutate(payModalTx._id)}
              >
                <WalletIcon className="w-4 h-4" /> {t('payWithWallet')}
              </Button>
              <Button
                variant="secondary"
                className="w-full"
                loading={payingOrderId === payModalTx._id}
                onClick={() => handleRazorpayPay(payModalTx)}
              >
                <CreditCard className="w-4 h-4" /> {t('payWithRazorpay')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Details & Timeline Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-gray-900">{selectedTx.orderId}</h3>
                <p className="text-xs text-gray-500">{selectedTx.transactionNumber}</p>
              </div>
              <button onClick={() => setSelectedTx(null)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 rounded-xl p-4">
              <div><span className="text-gray-500">{t('crop')}:</span> <strong>{selectedTx.productId?.title}</strong></div>
              <div><span className="text-gray-500">{t('quantity')}:</span> <strong>{selectedTx.quantity} {selectedTx.productId?.quantityUnit || 'kg'}</strong></div>
              <div><span className="text-gray-500">{t('agreedPrice')}:</span> <strong>{formatCurrency(selectedTx.agreedPrice)}</strong></div>
              <div><span className="text-gray-500">{t('totalAmount')}:</span> <strong>{formatCurrency(selectedTx.totalAmount)}</strong></div>
              <div><span className="text-gray-500">{t('farmer')}:</span> <strong>{selectedTx.farmerId?.name} ({selectedTx.farmerId?.phone})</strong></div>
              <div><span className="text-gray-500">{t('buyer')}:</span> <strong>{selectedTx.buyerId?.name} ({selectedTx.buyerId?.phone})</strong></div>
              <div><span className="text-gray-500">{t('paymentRef')}:</span> <strong>{selectedTx.paymentReference || '—'}</strong></div>
              <div><span className="text-gray-500">{t('settlementRef')}:</span> <strong>{selectedTx.settlementReference || '—'}</strong></div>
            </div>

            {/* Order Tracking Milestone Stepper */}
            {selectedTx.orderStatus !== 'cancelled' && selectedTx.orderStatus !== 'refunded' && (
              <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-4">
                <p className="text-xs font-extrabold text-emerald-900 mb-3 uppercase tracking-wider">
                  Live Order Tracking
                </p>
                <div className="grid grid-cols-7 gap-1 text-center">
                  {TRACKING_STEPS.map((step, i) => {
                    const currentIdx = getStepIndex(selectedTx);
                    const done = i <= currentIdx;
                    return (
                      <div key={step.key} className="flex flex-col items-center gap-1">
                        <div
                          className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                            done ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-gray-500'
                          }`}
                        >
                          {done ? '✓' : i + 1}
                        </div>
                        <span className={`text-[10px] leading-tight ${done ? 'font-bold text-emerald-900' : 'text-gray-400'}`}>
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <h4 className="font-bold text-sm text-gray-900 mb-2 flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-green-600" /> {t('orderTimeline')}
              </h4>
              <div className="space-y-2 border-l-2 border-green-200 pl-4">
                {(selectedTx.statusHistory && selectedTx.statusHistory.length > 0
                  ? selectedTx.statusHistory
                  : [{ status: selectedTx.orderStatus || selectedTx.status, actorRole: 'system', note: '', timestamp: selectedTx.createdAt }]
                ).map((entry, idx) => (
                  <div key={idx} className="text-xs">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                      <span className="font-bold text-gray-900">{formatLabel(entry.status)}</span>
                      <span className="text-gray-400">· {new Date(entry.timestamp).toLocaleString('en-IN')}</span>
                    </div>
                    {entry.note && <p className="text-gray-600 ml-5 mt-0.5">{entry.note}</p>}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {selectedTx.paymentStatus === 'paid' && (
                <>
                  <Button size="sm" onClick={() => handleOpenDigitalReceipt(selectedTx)}>
                    <Receipt className="w-3.5 h-3.5" /> View Digital Receipt
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => handleDownloadReceipt(selectedTx)}>
                    <Download className="w-3.5 h-3.5" /> {t('downloadReceipt')}
                  </Button>
                </>
              )}
              {isFarmer && selectedTx.settlementStatus === 'settled' && selectedTx.orderStatus !== 'completed' && selectedTx.orderStatus !== 'cancelled' && selectedTx.orderStatus !== 'refunded' && (
                <Button
                  size="sm"
                  onClick={() => {
                    deliveryMut.mutate({ txId: selectedTx._id, status: 'completed', notes: 'Completed by farmer after settlement' });
                    setSelectedTx(null);
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Complete Order
                </Button>
              )}
              {(isAdmin || (isBuyer && selectedTx.deliveryStatus !== 'in_transit' && selectedTx.deliveryStatus !== 'delivered')) &&
                selectedTx.orderStatus !== 'cancelled' &&
                selectedTx.orderStatus !== 'refunded' &&
                selectedTx.orderStatus !== 'completed' && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => {
                    deliveryMut.mutate({
                      txId: selectedTx._id,
                      status: selectedTx.paymentStatus === 'paid' ? 'refunded' : 'cancelled',
                      notes: isAdmin ? 'Admin cancellation/refund' : 'Buyer cancelled before transit',
                    });
                    setSelectedTx(null);
                  }}
                >
                  <AlertTriangle className="w-3.5 h-3.5" /> {selectedTx.paymentStatus === 'paid' ? t('refundOrder') : t('cancelOrder')}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Settlement Modal */}
      {settlementModalTx && isAdmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-purple-600" /> {t('updateSettlement')}
              </h3>
              <button onClick={() => setSettlementModalTx(null)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-600">
              {settlementModalTx.orderId} · {t('farmerNet')}: <strong>{formatCurrency(settlementModalTx.farmerAmount)}</strong>
            </p>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">{t('settlementStatus')}</label>
                <select
                  value={settlementForm.settlementStatus}
                  onChange={(e) => setSettlementForm((p) => ({ ...p, settlementStatus: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200"
                >
                  <option value="pending">{t('pending')}</option>
                  <option value="processing">{t('processing')}</option>
                  <option value="settled">{t('settled')}</option>
                  <option value="failed">{t('failed')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">{t('settlementRef')}</label>
                <input
                  value={settlementForm.settlementReference}
                  onChange={(e) => setSettlementForm((p) => ({ ...p, settlementReference: e.target.value }))}
                  placeholder="UTR / Payout Ref"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">{t('notes')}</label>
                <textarea
                  rows={2}
                  value={settlementForm.settlementNotes}
                  onChange={(e) => setSettlementForm((p) => ({ ...p, settlementNotes: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                className="flex-1"
                loading={settlementMut.isPending}
                onClick={() => settlementMut.mutate({ txId: settlementModalTx._id, payload: settlementForm })}
              >
                <Clock className="w-4 h-4" /> {t('save')}
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => setSettlementModalTx(null)}>
                {t('cancel')}
              </Button>
            </div>
          </div>
        </div>
      )}
      {/* Equipment Purchase History Section (Buyer & Farmer) */}
      {!isAdmin && (
        <div className="bg-white/92 backdrop-blur-md rounded-2xl border border-white/70 shadow-md p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-emerald-700" /> Equipment Purchase History &amp; Order Tracking ({equipmentOrders.length})
            </h2>
            <div className="flex gap-2 text-xs">
              <button
                onClick={() => setActiveSection('crops')}
                className={`px-3 py-1 rounded-full font-bold ${activeSection === 'crops' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-600'}`}
              >
                Crop Orders
              </button>
              <button
                onClick={() => setActiveSection('equipment')}
                className={`px-3 py-1 rounded-full font-bold ${activeSection === 'equipment' ? 'bg-emerald-700 text-white' : 'bg-gray-100 text-gray-600'}`}
              >
                Equipment Orders ({equipmentOrders.length})
              </button>
            </div>
          </div>
          {equipmentOrders.length === 0 ? (
            <p className="text-xs text-gray-500">No equipment orders placed yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {equipmentOrders.map((ord) => (
                <div key={ord._id} className="bg-gray-50 rounded-xl p-3.5 border border-gray-200 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="font-bold text-xs text-gray-900">
                      Tracking: <span className="font-mono text-emerald-700">{ord.trackingNumber}</span>
                    </p>
                    <p className="text-xs text-gray-600">
                      {ord.items.map((it) => `${it.name} × ${it.quantity}`).join(', ')}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {formatDate(ord.createdAt)} • {ord.shippingAddress}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-extrabold text-sm text-gray-900">{formatCurrency(ord.finalAmount)}</p>
                    {ord.rewardDiscount > 0 && (
                      <p className="text-[10px] text-emerald-700 font-semibold">Saved {formatCurrency(ord.rewardDiscount)}</p>
                    )}
                    <Badge color="green">{ord.status.toUpperCase()}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Digital Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-gray-900">Payment Confirmed — Digital Receipt</h3>
                  <p className="text-xs text-emerald-700 font-mono font-bold">{receiptModal.receiptNumber}</p>
                </div>
              </div>
              <button onClick={() => setReceiptModal(null)} className="p-1 rounded-lg hover:bg-gray-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4 space-y-2 text-xs">
              <div className="flex justify-between"><span className="text-gray-600">Order ID</span><strong className="font-mono">{receiptModal.orderId}</strong></div>
              <div className="flex justify-between"><span className="text-gray-600">Transaction No</span><strong className="font-mono">{receiptModal.transactionNumber}</strong></div>
              <div className="flex justify-between"><span className="text-gray-600">Date Issued</span><strong>{new Date(receiptModal.issuedAt).toLocaleString('en-IN')}</strong></div>
              <hr className="border-emerald-200" />
              <div className="flex justify-between"><span className="text-gray-600">Crop</span><strong>{receiptModal.cropName} ({receiptModal.cropCategory})</strong></div>
              <div className="flex justify-between"><span className="text-gray-600">Quantity &amp; Rate</span><strong>{receiptModal.quantity} {receiptModal.unit} @ {formatCurrency(receiptModal.agreedPrice)}</strong></div>
              <div className="flex justify-between"><span className="text-gray-600">Payment Method</span><strong>{formatLabel(receiptModal.paymentMethod)}</strong></div>
              <div className="flex justify-between"><span className="text-gray-600">Payment Reference</span><strong className="font-mono">{receiptModal.paymentReference}</strong></div>
              <hr className="border-emerald-200" />
              <div className="flex justify-between"><span className="text-gray-600">Farmer</span><strong>{receiptModal.farmer.name} ({receiptModal.farmer.phone})</strong></div>
              <div className="flex justify-between"><span className="text-gray-600">Buyer</span><strong>{receiptModal.buyer.name} ({receiptModal.buyer.phone})</strong></div>
              <hr className="border-emerald-200" />
              <div className="flex justify-between text-sm pt-1">
                <span className="font-bold text-gray-900">Total Paid</span>
                <strong className="text-emerald-800 text-base">{formatCurrency(receiptModal.totalAmount)}</strong>
              </div>
            </div>

            <div className="flex gap-2">
              <Button size="sm" className="flex-1" onClick={() => window.print()}>
                <Printer className="w-4 h-4" /> Print Receipt
              </Button>
              <Button size="sm" variant="outline" className="flex-1" onClick={() => setReceiptModal(null)}>
                {t('close')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
