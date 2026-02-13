import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbProduct,
  fetchUserListings,
  deleteProduct,
  markProductSold,
} from '@/lib/database';
import {
  Package,
  Loader2,
  Inbox,
  ChevronDown,
  ChevronUp,
  Trash2,
  CheckCircle,
  Clock,
  Tag,
} from 'lucide-react';
import { formatRs } from '@/lib/pricing';
import { categoryLabels } from '@/data/products';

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

export default function MyListingsPanel() {
  const { user } = useAuth();
  const [listings, setListings] = useState<DbProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(true);
  const [filter, setFilter] = useState<'all' | 'active' | 'sold'>('all');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    fetchUserListings(user.id)
      .then(setListings)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const filtered =
    filter === 'all'
      ? listings
      : filter === 'active'
      ? listings.filter((p) => !p.is_sold)
      : listings.filter((p) => p.is_sold);

  const activeCount = listings.filter((p) => !p.is_sold).length;
  const soldCount = listings.filter((p) => p.is_sold).length;

  const handleMarkSold = async (productId: string) => {
    setActionLoading(productId);
    try {
      await markProductSold(productId);
      setListings((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, is_sold: true } : p))
      );
    } catch (err) {
      console.error('Failed to mark as sold:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this listing?')) return;
    setActionLoading(productId);
    try {
      await deleteProduct(productId);
      setListings((prev) => prev.filter((p) => p.id !== productId));
    } catch (err) {
      console.error('Failed to delete listing:', err);
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-stone-100 overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-6 py-4 border-b border-stone-100 hover:bg-stone-50/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-[#FB9B8F]"><Package className="w-4 h-4" /></span>
          <span className="font-semibold text-sm text-stone-800">My Listings</span>
          {activeCount > 0 && (
            <span className="ml-1 px-2 py-0.5 bg-[#FB9B8F]/10 text-[#F57799] text-[10px] font-bold rounded-full">
              {activeCount} active
            </span>
          )}
        </div>
        {expanded ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
      </button>

      {expanded && (
        <div>
          {/* Filters */}
          {listings.length > 0 && (
            <div className="flex gap-1 px-6 pt-4 pb-2">
              {(['all', 'active', 'sold'] as const).map((f) => {
                const count =
                  f === 'all' ? listings.length : f === 'active' ? activeCount : soldCount;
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
                    {f === 'all'
                      ? `All (${count})`
                      : `${f.charAt(0).toUpperCase() + f.slice(1)} (${count})`}
                  </button>
                );
              })}
            </div>
          )}

          {/* Content */}
          <div className="px-6 pb-5">
            {loading ? (
              <div className="flex justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin text-[#FB9B8F]" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-10">
                <Inbox className="w-10 h-10 text-stone-200 mx-auto mb-3" />
                <p className="text-sm text-stone-400">
                  {listings.length === 0
                    ? 'No listings yet'
                    : 'No listings match this filter'}
                </p>
                {listings.length === 0 && (
                  <p className="text-xs text-stone-300 mt-1">
                    Items you list for sale will appear here.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3 mt-2">
                {filtered.map((product) => {
                  const isActioning = actionLoading === product.id;
                  return (
                    <div
                      key={product.id}
                      className="border border-stone-100 rounded-xl p-4 hover:shadow-sm transition-shadow"
                    >
                      <div className="flex items-start gap-3">
                        {/* Product image */}
                        <img
                          src={product.image_url}
                          alt={product.title}
                          className="w-14 h-14 rounded-lg object-cover flex-shrink-0"
                        />

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-stone-800 truncate">
                                {product.title}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-xs text-stone-400">
                                  {timeAgo(product.created_at)}
                                </span>
                                <span className="text-stone-200">·</span>
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-stone-100 text-stone-500">
                                  {categoryLabels[product.category] || product.category}
                                </span>
                              </div>
                            </div>
                            <span
                              className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                                product.is_sold
                                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                  : 'bg-blue-50 border-blue-200 text-blue-700'
                              }`}
                            >
                              {product.is_sold ? (
                                <><CheckCircle className="w-3 h-3" /> Sold</>
                              ) : (
                                <><Clock className="w-3 h-3" /> Active</>
                              )}
                            </span>
                          </div>

                          {/* Price */}
                          <div className="mt-2 flex items-center gap-3">
                            <span className="text-base font-bold text-stone-800">
                              {formatRs(product.price)}
                            </span>
                            {product.original_price > product.price && (
                              <span className="text-xs text-stone-400 line-through">
                                {formatRs(product.original_price)}
                              </span>
                            )}
                          </div>

                          {/* Actions */}
                          {!product.is_sold && (
                            <div className="mt-3 flex items-center gap-2">
                              <button
                                onClick={() => handleMarkSold(product.id)}
                                disabled={isActioning}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                              >
                                {isActioning ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <CheckCircle className="w-3 h-3" />
                                )}
                                Mark as Sold
                              </button>
                              <button
                                onClick={() => handleDelete(product.id)}
                                disabled={isActioning}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors disabled:opacity-50"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </button>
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
