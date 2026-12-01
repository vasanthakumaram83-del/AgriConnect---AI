import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../config/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { Card, StatCard, Badge, Button, Loading, PageBanner } from '../../components/ui/UI';
import { Reward, RewardLedgerEntry } from '../../types';
import { Gift, Award, ShoppingBag } from 'lucide-react';

export function FarmerRewards() {
  const { t, formatDate } = useLanguage();
  const { data: reward, isLoading } = useQuery<Reward>({
    queryKey: ['my-rewards'],
    queryFn: async () => (await api.get('/rewards')).data.data,
  });

  const { data: history = [] } = useQuery<RewardLedgerEntry[]>({
    queryKey: ['reward-history'],
    queryFn: async () => (await api.get('/rewards/history')).data.data,
  });

  if (isLoading) return <Loading text={t('loading')} />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <PageBanner
        theme="green"
        badge="FARMER LOYALTY PROGRAM"
        title={t('salesRewards')}
        subtitle="Earn platform loyalty credits for free registration, crop listings, and completed sales. Redeem for equipment discounts."
        actions={
          <Link to="/equipment">
            <Button className="bg-white text-green-900 hover:bg-green-50 font-bold">
              <ShoppingBag className="w-4 h-4" /> Redeem in Equipment Shop
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard theme="green" label="Available Points" value={reward?.availablePoints ?? 0} icon={<Gift className="w-5 h-5" />} subtext="1 Point = ₹1 Equipment Discount" />
        <StatCard theme="green" label="Total Earned" value={reward?.totalPoints ?? 0} icon={<Award className="w-5 h-5" />} />
        <StatCard theme="green" label="Loyalty Tier" value={(reward?.tier || 'bronze').toUpperCase()} icon={<Award className="w-5 h-5" />} subtext={`Redeemed: ${reward?.redeemedPoints ?? 0} pts`} />
      </div>

      <Card accent="green" className="space-y-4">
        <h2 className="text-lg font-extrabold text-gray-900">Points Ledger History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-gray-500">No reward activity recorded yet.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {history.map((entry) => (
              <div key={entry._id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-900">{entry.description}</p>
                  <p className="text-xs text-gray-500">{new Date(entry.createdAt).toLocaleString('en-IN')} • {entry.source}</p>
                </div>
                <Badge color={entry.type === 'earned' ? 'green' : 'amber'}>
                  {entry.type === 'earned' ? `+${entry.points}` : `-${entry.points}`} pts
                </Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
