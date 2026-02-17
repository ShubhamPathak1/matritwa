import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbOfferWithDetails,
  fetchOffersForSeller,
  updateOfferStatus,
} from '@/lib/database';
import {
  Tag,
  Check,
  X,
  Clock,
  Loader2,
  Package,
  DollarSign,
  User,
  ChevronDown,
  ChevronUp,
  Inbox,
  ShoppingBag,
  Truck,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { sellerReceives, sellerFee, formatRs, COMMISSION_RATE } from '@/lib/pricing';

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  pending: {
    label: 'Pending',
    color: 'text-amber-700',
    bg: 'bg-amber-50 border-amber-200',
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  accepted: {
    label: 'Accepted',
    color: 'text-aama-700',
    bg: 'bg-aama-50 border-aama-200',
    icon: <Check className="w-3.5 h-3.5" />,
  },
  rejected: {
    label: 'Declined',
    color: 'text-red-600',
    bg: 'bg-red-50 border-red-200',
    icon: <X className="w-3.5 h-3.5" />,
  },
};

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function OffersPanel({ onMessageBuyer }: { onMessageBuyer?: (productId: string, buyerId: string) => void }) {
  const { user } = useAuth();
  const [offers, setOffers] = useState<DbOfferWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  const [expanded, setExpanded] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchOffersForSeller(user.id)
      .then(setOffers)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const handleAction = async (offerId: string, action: 'accepted' | 'rejected') => {
    setActionLoading(offerId);
    try {
      const updated = await updateOfferStatus(offerId, action);
      setOffers((prev) => prev.map((o) => (o.id === offerId ? updated : o)));
    } catch (err) {
      console.error('Failed to update offer:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = filter === 'all' ? offers : offers.filter((o) => o.status === filter);
  const pendingCount = offers.filter((o) => o.status === 'pending').length;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-6 py-4 border-b border-stone-100 hover:bg-stone-50/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-[#FB9B8F]"><Tag className="w-4 h-4" /></span>
          <span className="font-semibold text-sm text-stone-800">Buyer Requests</span>
          {pendingCount > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded-full">
              {pendingCount} new
            </span>
          )}
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
      </button>

      {expanded && (
        <div>
          {/* Filter tabs */}
          {offers.length > 0 && (
            <div className="flex gap-1 px-6 pt-4 pb-2">
              {(['all', 'pending', 'accepted', 'rejected'] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                    filter === f
                      ? 'bg-[#FB9B8F]/10 text-[#F57799] font-semibold'
                      : 'text-stone-400 hover:text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  {f === 'all' ? `All (${offers.length})` : f === 'pending' ? `Pending (${pendingCount})` : f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
          )}

          <div className="px-6 pb-5">
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-[#FB9B8F]" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-10">
                <Inbox className="w-10 h-10 text-stone-200 mx-auto mb-3" />
                <p className="text-sm text-stone-400">
                  {offers.length === 0 ? 'No offers received yet' : 'No offers match this filter'}
                </p>
                {offers.length === 0 && (
                  <p className="text-xs text-stone-300 mt-1">
                    When buyers make offers on your items, they'll appear here.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3 mt-2">
                {filtered.map((offer) => {
                  const cfg = statusConfig[offer.status] || statusConfig.pending;
                  const isActioning = actionLoading === offer.id;

                  return (
                    <div
                      key={offer.id}
                      className="border border-stone-100 rounded-xl p-4 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-start gap-3">
                        {/* Product image */}
                        {offer.product && (
                          <img
                            src={offer.product.image_url}
                            alt={offer.product.title}
                            className="w-14 h-14 rounded-xl object-cover flex-shrink-0 border border-stone-100"
                          />
                        )}

                        <div className="flex-1 min-w-0">
                          {/* Product title + status */}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-stone-800 truncate">
                                {offer.product?.title || 'Unknown Product'}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                <div className="flex items-center gap-1 text-stone-400 text-xs">
                                  <User className="w-3 h-3" />
                                  <span>{offer.buyer?.name || 'Unknown'}</span>
                                </div>
                                {offer.buyer?.phone_number && (
                                  <>
                                    <span className="text-stone-200">·</span>
                                    <div className="flex items-center gap-1 text-stone-400 text-xs">
                                      <Phone className="w-3 h-3" />
                                      <span>{offer.buyer.phone_number}</span>
                                    </div>
                                  </>
                                )}
                                <span className="text-stone-200">·</span>
                                <span className="text-xs text-stone-400">{timeAgo(offer.created_at)}</span>
                                <span className="text-stone-200">·</span>
                                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                  offer.offer_type === 'direct'
                                    ? 'bg-blue-50 text-blue-600'
                                    : 'bg-amber-50 text-amber-600'
                                }`}>
                                  {offer.offer_type === 'direct' ? 'Direct Buy' : 'Bargain'}
                                </span>
                              </div>
                            </div>
                            <span className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border ${cfg.bg} ${cfg.color}`}>
                              {cfg.icon} {cfg.label}
                            </span>
                          </div>

                          {/* Offer amount vs listed price */}
                          <div className="mt-2.5 space-y-1.5">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1">
                                <DollarSign className="w-3.5 h-3.5 text-[#FB9B8F]" />
                                <span className="text-base font-bold text-stone-800">
                                  {formatRs(offer.amount)}
                                </span>
                              </div>
                              {offer.product && (
                                <span className="text-xs text-stone-400">
                                  Listed: {formatRs(offer.product.price)}
                                </span>
                              )}
                              {offer.product && (
                                <span className={`text-xs font-medium ${
                                  offer.amount >= offer.product.price ? 'text-aama-600' : 'text-amber-600'
                                }`}>
                                  {offer.amount >= offer.product.price
                                    ? '↑ At or above asking'
                                    : `↓ ${Math.round(((offer.product.price - offer.amount) / offer.product.price) * 100)}% below`}
                                </span>
                              )}
                            </div>
                            {/* Commission breakdown */}
                            <div className="flex items-center gap-2 text-xs text-stone-400">
                              <span>Fee: −{formatRs(sellerFee(offer.amount))}</span>
                              <span className="text-stone-200">·</span>
                              <span className="font-medium text-[#F57799]">You receive: {formatRs(sellerReceives(offer.amount))}</span>
                            </div>
                          </div>

                          {/* Action buttons for pending offers */}
                          {offer.status === 'pending' && (
                            <div className="flex items-center gap-2 mt-3">
                              <button
                                onClick={() => handleAction(offer.id, 'accepted')}
                                disabled={isActioning}
                                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#FB9B8F] to-[#F57799] rounded-lg hover:shadow-md transition-all disabled:opacity-50"
                              >
                                {isActioning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                Accept
                              </button>
                              <button
                                onClick={() => handleAction(offer.id, 'rejected')}
                                disabled={isActioning}
                                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-all disabled:opacity-50"
                              >
                                {isActioning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                                Decline
                              </button>
                              {onMessageBuyer && offer.buyer && offer.product && (
                                <button
                                  onClick={() => onMessageBuyer(offer.product!.id, offer.buyer!.id)}
                                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#F57799] bg-[#FB9B8F]/10 border border-[#FB9B8F]/30 rounded-lg hover:bg-[#FB9B8F]/20 transition-all"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  Message
                                </button>
                              )}
                            </div>
                          )}

                          {/* Message button for accepted/rejected offers */}
                          {offer.status !== 'pending' && onMessageBuyer && offer.buyer && offer.product && (
                            <div className="flex items-center gap-2 mt-3">
                              <button
                                onClick={() => onMessageBuyer(offer.product!.id, offer.buyer!.id)}
                                className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#F57799] bg-[#FB9B8F]/10 border border-[#FB9B8F]/30 rounded-lg hover:bg-[#FB9B8F]/20 transition-all"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Message Buyer
                              </button>
                            </div>
                          )}

                          {/* Shipment banner for accepted offers */}
                          {offer.status === 'accepted' && (
                            <div className="mt-3 flex items-center gap-2 p-2.5 bg-aama-50 border border-aama-200 rounded-lg">
                              <Truck className="w-4 h-4 text-aama-600 flex-shrink-0" />
                              <div>
                                <p className="text-xs font-semibold text-aama-700">Prepare your item for shipment</p>
                                <p className="text-[11px] text-aama-600 mt-0.5">Pack the item and coordinate delivery with the buyer.</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
