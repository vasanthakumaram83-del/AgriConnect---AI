import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { Card, StatCard, Badge, Button, Loading, PageBanner } from '../../components/ui/UI';
import { Wallet, WalletLedgerEntry } from '../../types';
import toast from 'react-hot-toast';
import { Wallet as WalletIcon, PlusCircle, ShieldCheck, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

export function BuyerWallet() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [topupAmount, setTopupAmount] = useState('5000');
  const [processing, setProcessing] = useState(false);

  const { data: wallet, isLoading } = useQuery<Wallet>({
    queryKey: ['wallet'],
    queryFn: async () => (await api.get('/wallet')).data.data,
  });

  const { data: ledgerData } = useQuery<{ transactions: WalletLedgerEntry[] }>({
    queryKey: ['wallet-transactions'],
    queryFn: async () => (await api.get('/wallet/transactions')).data.data,
  });

  const handleAddMoney = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(topupAmount);
    if (!amount || amount < 10) return toast.error('Minimum top-up is ₹10');

    setProcessing(true);
    try {
      const orderRes = await api.post('/payments/create-order', { amount });
      const { orderId, isSimulated, keyId, amount: amountPaise, currency } = orderRes.data.data;

      if (isSimulated || !(window as unknown as { Razorpay?: unknown }).Razorpay) {
        await api.post('/payments/verify', {
          razorpay_order_id: orderId,
          razorpay_payment_id: `pay_sim_${Date.now()}`,
          razorpay_signature: 'simulated_sandbox_signature',
        });
        toast.success(`₹${amount.toLocaleString('en-IN')} credited via Razorpay Sandbox Simulation!`);
        queryClient.invalidateQueries({ queryKey: ['wallet'] });
        queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
      } else {
        const RazorpayCtor = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
        const rzp = new RazorpayCtor({
          key: keyId,
          amount: amountPaise,
          currency,
          name: 'AgriConnect AI',
          description: 'Buyer Prepaid Wallet Top-Up',
          order_id: orderId,
          handler: async (response: Record<string, string>) => {
            await api.post('/payments/verify', response);
            toast.success(`₹${amount.toLocaleString('en-IN')} added to wallet!`);
            queryClient.invalidateQueries({ queryKey: ['wallet'] });
            queryClient.invalidateQueries({ queryKey: ['wallet-transactions'] });
          },
        });
        rzp.open();
      }
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Top-up failed';
      toast.error(msg);
    } finally {
      setProcessing(false);
    }
  };

  if (isLoading) return <Loading text={t('loading')} />;

  const entries = ledgerData?.transactions || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="blue"
        badge="RAZORPAY-SECURED DIGITAL WALLET"
        title="Buyer Prepaid Wallet"
        subtitle="Manage funds with server-verified signatures and an immutable transaction ledger."
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard theme="blue" label="Available Balance" value={`₹${(wallet?.balance ?? 0).toLocaleString('en-IN')}`} icon={<WalletIcon className="w-5 h-5" />} />
        <StatCard theme="blue" label="Total Deposited" value={`₹${(wallet?.totalDeposited ?? 0).toLocaleString('en-IN')}`} icon={<ArrowDownLeft className="w-5 h-5" />} />
        <StatCard theme="blue" label="Total Settled" value={`₹${(wallet?.totalSpent ?? 0).toLocaleString('en-IN')}`} icon={<ArrowUpRight className="w-5 h-5" />} />
      </div>

      <Card accent="blue" className="space-y-4 border-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-gray-900">Add Funds (Razorpay Test Mode / Sandbox)</h2>
          <Badge color="blue">
            <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Server-Verified
          </Badge>
        </div>
        <form onSubmit={handleAddMoney} className="flex flex-col sm:flex-row gap-3">
          <input
            type="number"
            min={10}
            max={500000}
            value={topupAmount}
            onChange={(e) => setTopupAmount(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl border border-blue-200 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-400"
            placeholder="Enter amount in ₹"
          />
          <div className="flex gap-2">
            {['1000', '5000', '10000'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setTopupAmount(preset)}
                className="px-3 py-2 rounded-xl border border-blue-200 text-xs font-bold text-blue-700 hover:bg-blue-50 cursor-pointer"
              >
                +₹{Number(preset).toLocaleString('en-IN')}
              </button>
            ))}
          </div>
          <Button type="submit" variant="blue" loading={processing}>
            <PlusCircle className="w-4 h-4" /> Add Money
          </Button>
        </form>
      </Card>

      <Card accent="blue" className="space-y-4">
        <h2 className="text-lg font-extrabold text-gray-900">Wallet Ledger History</h2>
        {entries.length === 0 ? (
          <p className="text-sm text-gray-500">No wallet transactions yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {entries.map((tx) => (
              <div key={tx._id} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{tx.description}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(tx.createdAt).toLocaleString('en-IN')} • Balance After: ₹{tx.newBalance.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`font-bold text-sm ${tx.type === 'credit' ? 'text-emerald-700' : 'text-red-600'}`}>
                    {tx.type === 'credit' ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                  </p>
                  <Badge color={tx.type === 'credit' ? 'green' : 'amber'}>{tx.type.toUpperCase()}</Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
