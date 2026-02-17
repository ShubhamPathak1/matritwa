import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbOfferWithDetails,
  fetchOrdersForBuyer,
} from '@/lib/database';
import {
  ShoppingBag,
  Clock,
  Check,
  X,
  Loader2,
  Inbox,
  ChevronDown,
  ChevronUp,
  Truck,
  Package,
  Phone,
  User,
} from 'lucide-react';
import { buyerTotal, formatRs } from '@/lib/pricing';

const statusConfig: Record<string, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
  pending: {
    label: 'Awaiting Seller',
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

export default function MyOrdersPanel() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<DbOfferWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(true);
  const [filter, setFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');

  useEffect(() => {
    if (!user) return;
    fetchOrdersForBuyer(user.id)
      .then(setOrders)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const filtered = filter === 'all' ? orders : orders.filter((o) => o.status === filter);
  const activeCount = orders.filter((o) => o.status === 'pending' || o.status === 'accepted').length;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-6 py-4 border-b border-stone-100 hover:bg-stone-50/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-[#FB9B8F]"><ShoppingBag className="w-4 h-4" /></span>
          <span className="font-semibold text-sm text-stone-800">My Orders</span>
          {activeCount > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full">
              {activeCount} active
            </span>
          )}
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
      </button>

      {expanded && (
        <div>
          {/* Filter tabs */}
          {orders.length > 0 && (
            <div className="flex gap-1 px-6 pt-4 pb-2">
              {(['all', 'pending', 'accepted', 'rejected'] as const).map((f) => {
                const count = f === 'all' ? orders.length : orders.filter((o) => o.status === f).length;
                return (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all ${
                      filter === f
                        ? 'bg-[#FB9B8F]/10 text-[#F57799] font-semibold'
                        : 'text-stone-400 hover:text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {f === 'all' ? `All (${count})` : `${f.charAt(0).toUpperCase() + f.slice(1)} (${count})`}
                  </button>
                );
              })}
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
                  {orders.length === 0 ? 'No orders yet' : 'No orders match this filter'}
                </p>
                {orders.length === 0 && (
                  <p className="text-xs text-stone-300 mt-1">
                    When you buy items from the marketplace, they'll appear here.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3 mt-2">
                {filtered.map((order) => {
                  const cfg = statusConfig[order.status] || statusConfig.pending;

                  return (
                    <div
                      key={order.id}
                      className="border border-stone-100 rounded-xl p-4 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-start gap-3">
                        {/* Product image */}
                        {order.product && (
                          <img
                            src={order.product.image_url}
                            alt={order.product.title}
                            className="w-14 h-14 rounded-xl object-cover flex-shrink-0 border border-stone-100"
                          />
                        )}

                        <div className="flex-1 min-w-0">
                          {/* Product title + status */}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold text-stone-800 truncate">
                                {order.product?.title || 'Unknown Product'}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                {order.product?.seller && (
                                  <>
                                    <div className="flex items-center gap-1 text-stone-400 text-xs">
                                      <User className="w-3 h-3" />
                                      <span>{order.product.seller.name}</span>
                                    </div>
                                    {order.product.seller.phone_number && (
                                      <>
                                        <span className="text-stone-200">·</span>
                                        <div className="flex items-center gap-1 text-stone-400 text-xs">
                                          <Phone className="w-3 h-3" />
                                          <span>{order.product.seller.phone_number}</span>
                                        </div>
                                      </>
                                    )}
                                    <span className="text-stone-200">·</span>
                                  </>
                                )}
                                <span className="text-xs text-stone-400">{timeAgo(order.created_at)}</span>
                                <span className="text-stone-200">·</span>
                                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                  order.offer_type === 'direct'
                                    ? 'bg-blue-50 text-blue-600'
                                    : 'bg-amber-50 text-amber-600'
                                }`}>
                                  {order.offer_type === 'direct' ? 'Direct Buy' : 'Bargain'}
                                </span>
                              </div>
                            </div>
                            <span className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border ${cfg.bg} ${cfg.color}`}>
                              {cfg.icon} {cfg.label}
                            </span>
                          </div>

                          {/* Price info */}
                          <div className="mt-2 flex items-center gap-3">
                            <span className="text-base font-bold text-stone-800">
                              {formatRs(buyerTotal(order.amount))}
                            </span>
                            <span className="text-xs text-stone-400">
                              (Base: {formatRs(order.amount)})
                            </span>
                          </div>

                          {/* Status-specific banners */}
                          {order.status === 'pending' && (
                            <div className="mt-3 flex items-center gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg">
                              <Clock className="w-4 h-4 text-amber-600 flex-shrink-0" />
                              <p className="text-xs text-amber-700">Waiting for seller to accept your request...</p>
                            </div>
                          )}

                          {order.status === 'accepted' && (
                            <div className="mt-3 flex items-center gap-2 p-2.5 bg-aama-50 border border-aama-200 rounded-lg">
                              <Truck className="w-4 h-4 text-aama-600 flex-shrink-0" />
                              <div>
                                <p className="text-xs font-semibold text-aama-700">Your item is underway!</p>
                                <p className="text-[11px] text-aama-600 mt-0.5">The seller is preparing your item for delivery.</p>
                              </div>
                            </div>
                          )}

                          {order.status === 'rejected' && (
                            <div className="mt-3 flex items-center gap-2 p-2.5 bg-red-50 border border-red-200 rounded-lg">
                              <X className="w-4 h-4 text-red-500 flex-shrink-0" />
                              <p className="text-xs text-red-600">The seller declined this request.</p>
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
