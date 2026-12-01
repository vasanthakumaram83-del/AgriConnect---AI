import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../config/api';
import { useSocket } from '../../contexts/SocketContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { Card, Badge, Button, Loading } from '../../components/ui/UI';
import { Product, Bid } from '../../types';
import toast from 'react-hot-toast';
import { CheckCircle2, XCircle, Trophy, ArrowLeft, Radio } from 'lucide-react';

export function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const { t, formatCurrency } = useLanguage();
  const queryClient = useQueryClient();
  const { socket, joinProduct, leaveProduct } = useSocket();
  const [actionId, setActionId] = useState<string | null>(null);

  const { data, isLoading } = useQuery<{ product: Product; bids: Bid[] }>({
    queryKey: ['product-detail', id],
    queryFn: async () => (await api.get(`/products/${id}`)).data.data,
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (!id) return;
    joinProduct(id);
    const onBidNew = () => {
      toast.success('New live bid received!', { icon: '📈' });
      queryClient.invalidateQueries({ queryKey: ['product-detail', id] });
    };
    const onClosed = () => {
      queryClient.invalidateQueries({ queryKey: ['product-detail', id] });
    };
    socket?.on('bid:new', onBidNew);
    socket?.on('listing:closed', onClosed);
    return () => {
      leaveProduct(id);
      socket?.off('bid:new', onBidNew);
      socket?.off('listing:closed', onClosed);
    };
  }, [id, socket, joinProduct, leaveProduct, queryClient]);

  const handleAccept = async (bidId: string) => {
    setActionId(bidId);
    try {
      await api.patch(`/bids/${bidId}/accept`);
      toast.success('Bid accepted! Listing closed, transaction recorded & +200 Reward Points credited.');
      queryClient.invalidateQueries({ queryKey: ['product-detail', id] });
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      queryClient.invalidateQueries({ queryKey: ['my-rewards'] });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Could not accept bid';
      toast.error(msg);
    } finally {
      setActionId(null);
    }
  };

  const handleReject = async (bidId: string) => {
    setActionId(bidId);
    try {
      await api.patch(`/bids/${bidId}/reject`);
      toast.success('Bid declined.');
      queryClient.invalidateQueries({ queryKey: ['product-detail', id] });
    } catch {
      toast.error('Failed to decline bid');
    } finally {
      setActionId(null);
    }
  };

  if (isLoading || !data) return <Loading text={t('loading')} />;
  const { product, bids } = data;
  const isClosed = !['active', 'bidding'].includes(product.status);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link to="/farmer/dashboard" className="inline-flex items-center gap-1.5 text-sm font-bold text-green-700 hover:underline">
        <ArrowLeft className="w-4 h-4" /> {t('dashboard')}
      </Link>

      <Card accent="green" className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold text-gray-900">{product.title}</h1>
            <Badge color={isClosed ? 'blue' : 'green'}>{product.status.replace('_', ' ').toUpperCase()}</Badge>
          </div>
          <p className="text-sm text-gray-600 mt-1">
            {product.quantity} {product.quantityUnit} • Grade {product.qualityGrade} • {product.location}, {product.state}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Min Price: ₹{product.minimumPrice}/{product.quantityUnit} • Expected: ₹{product.expectedPrice}/{product.quantityUnit}
          </p>
        </div>
        <div className="bg-green-50 border border-green-200 px-5 py-3.5 rounded-2xl text-right">
          <p className="text-xs font-bold text-green-800 flex items-center justify-end gap-1">
            <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse" /> LIVE HIGHEST BID
          </p>
          <p className="text-3xl font-extrabold text-green-800">
            {product.currentHighestBid > 0 ? `₹${product.currentHighestBid}` : '—'}
          </p>
          <p className="text-xs text-green-700 font-medium">{product.totalBids} total bids</p>
        </div>
      </Card>

      <div className="space-y-3">
        <h2 className="text-xl font-extrabold text-gray-900">Compare Buyer Offers ({bids.length})</h2>
        {bids.length === 0 ? (
          <Card accent="green">
            <p className="text-sm text-gray-500">No bids received yet. Share or wait for verified buyers to compete.</p>
          </Card>
        ) : (
          bids.map((b, idx) => {
            const buyerName = typeof b.buyerId === 'object' ? b.buyerId.name : 'Verified Buyer';
            const isTop = idx === 0 && b.status !== 'rejected';
            return (
              <Card key={b._id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isTop ? 'border-2 border-green-500 bg-green-50/20' : 'border-green-100'}`}>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {isTop && <Trophy className="w-4 h-4 text-amber-500" />}
                    <span className="font-bold text-gray-900">{buyerName}</span>
                    <Badge color={b.status === 'accepted' ? 'green' : b.status === 'rejected' ? 'red' : 'amber'}>
                      {b.status.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-700">
                    Offer: <strong className="text-green-800">{formatCurrency(b.amount)}/{product.quantityUnit}</strong> for {b.quantity} {product.quantityUnit} ({t('totalAmount')}: <strong>{formatCurrency(b.amount * b.quantity)}</strong>)
                  </p>
                  {b.message && <p className="text-xs text-gray-500 italic">&ldquo;{b.message}&rdquo;</p>}
                </div>

                {!isClosed && ['active', 'outbid'].includes(b.status) && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      loading={actionId === b._id}
                      onClick={() => handleAccept(b._id)}
                    >
                      <CheckCircle2 className="w-4 h-4" /> {t('acceptBid')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      loading={actionId === b._id}
                      onClick={() => handleReject(b._id)}
                    >
                      <XCircle className="w-4 h-4 text-red-500" /> {t('declineBid')}
                    </Button>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
