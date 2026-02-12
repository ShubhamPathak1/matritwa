import React, { useState } from 'react';
import { X, Heart, MapPin, Clock, Star, Shield, MessageCircle, Tag, ChevronRight } from 'lucide-react';
import { DbProduct, createOffer } from '@/lib/database';
import { useAuth } from '@/contexts/AuthContext';
import { categoryLabels } from '@/data/products';

interface ProductDetailModalProps {
  product: DbProduct;
  isFavorited: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onMessageSeller: (product: DbProduct) => void;
  onNeedAuth: () => void;
}

function daysAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  return days < 1 ? 'Today' : `${days} day${days > 1 ? 's' : ''} ago`;
}

export default function ProductDetailModal({
  product,
  isFavorited,
  onClose,
  onToggleFavorite,
  onMessageSeller,
  onNeedAuth,
}: ProductDetailModalProps) {
  const { user } = useAuth();
  const [showOffer, setShowOffer] = useState(false);
  const [offerAmount, setOfferAmount] = useState('');
  const [offerSent, setOfferSent] = useState(false);
  const [offerError, setOfferError] = useState('');

  const discount = Math.round(((product.original_price - product.price) / product.original_price) * 100);

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { onNeedAuth(); return; }
    if (!offerAmount) return;
    setOfferError('');

    try {
      await createOffer(product.id, user.id, parseFloat(offerAmount));
      setOfferSent(true);
      setTimeout(() => {
        setOfferSent(false);
        setShowOffer(false);
        setOfferAmount('');
      }, 2000);
    } catch (err: any) {
      setOfferError(err.message || 'Failed to send offer');
    }
  };

  const conditionColors: Record<string, string> = {
    'Like New': 'bg-emerald-100 text-emerald-700 border-emerald-200',
    'Gently Used': 'bg-amber-100 text-amber-700 border-amber-200',
    'Well-Loved': 'bg-rose-100 text-rose-700 border-rose-200',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-md hover:bg-white transition-colors"
        >
          <X className="w-5 h-5 text-stone-600" />
        </button>

        <div className="md:flex">
          {/* Image */}
          <div className="md:w-1/2 relative">
            <div className="aspect-square">
              <img src={product.image_url} alt={product.title} className="w-full h-full object-cover md:rounded-l-3xl" />
            </div>
            <div className="absolute bottom-4 left-4 flex gap-2">
              <span className={`px-3 py-1.5 text-xs font-semibold rounded-full border ${conditionColors[product.condition] || ''}`}>
                {product.condition}
              </span>
              {discount > 40 && (
                <span className="px-3 py-1.5 bg-[#7BAE7F] text-white text-xs font-bold rounded-full">{discount}% off</span>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="md:w-1/2 p-6 md:p-8">
            <h2 className="text-2xl font-bold text-stone-800 mb-2">{product.title}</h2>
            <div className="flex items-baseline gap-3 mb-4">
              <span className="text-3xl font-bold text-[#5a9060]">${product.price}</span>
              <span className="text-lg text-stone-400 line-through">${product.original_price}</span>
            </div>

            <div className="flex flex-wrap gap-2 mb-5">
              {product.size && (
                <span className="px-3 py-1 bg-stone-100 text-stone-600 text-sm rounded-lg font-medium">Size: {product.size}</span>
              )}
              {product.age_range && (
                <span className="px-3 py-1 bg-stone-100 text-stone-600 text-sm rounded-lg font-medium">Age: {product.age_range}</span>
              )}
              <span className="px-3 py-1 bg-stone-100 text-stone-600 text-sm rounded-lg font-medium">
                {categoryLabels[product.category] || product.category}
              </span>
            </div>

            <p className="text-stone-600 text-sm leading-relaxed mb-6">{product.description}</p>

            <div className="flex items-center gap-2 text-sm text-stone-500 mb-6">
              <MapPin className="w-4 h-4" /><span>{product.location}</span>
              <span className="mx-2 text-stone-300">|</span>
              <Clock className="w-4 h-4" /><span>{daysAgo(product.created_at)}</span>
            </div>

            {/* Seller Card */}
            {product.seller && (
              <div className="bg-stone-50 rounded-2xl p-4 mb-6">
                <div className="flex items-center gap-3">
                  <img src={product.seller.avatar_url} alt={product.seller.name} className="w-12 h-12 rounded-full object-cover ring-2 ring-white shadow-sm" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-stone-800">{product.seller.name}</span>
                      <Shield className="w-4 h-4 text-[#7BAE7F]" />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-stone-500 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                        {product.seller.rating} ({product.seller.reviews_count})
                      </span>
                      <span>Mom since {product.seller.mom_since}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-stone-500">Responds</span>
                    <p className="text-xs font-semibold text-[#5a9060]">{product.seller.response_time}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="space-y-3">
              <button
                onClick={() => {
                  if (!user) { onNeedAuth(); return; }
                  onMessageSeller(product);
                }}
                className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-gradient-to-r from-[#7BAE7F] to-[#5a9060] text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-[#7BAE7F]/25 transition-all active:scale-[0.98]"
              >
                <MessageCircle className="w-5 h-5" />
                Message Seller
              </button>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (!user) { onNeedAuth(); return; }
                    setShowOffer(!showOffer);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 border-2 border-[#7BAE7F] text-[#5a9060] font-semibold rounded-xl hover:bg-[#7BAE7F]/5 transition-all"
                >
                  <Tag className="w-4 h-4" />Make an Offer
                </button>
                <button
                  onClick={() => onToggleFavorite(product.id)}
                  className={`px-4 py-3 rounded-xl border-2 transition-all ${
                    isFavorited ? 'bg-rose-50 border-rose-300 text-rose-500' : 'border-stone-200 text-stone-500 hover:border-rose-300 hover:text-rose-500'
                  }`}
                >
                  <Heart className={`w-5 h-5 ${isFavorited ? 'fill-rose-500' : ''}`} />
                </button>
              </div>
            </div>

            {/* Offer Form */}
            {showOffer && (
              <form onSubmit={handleSendOffer} className="mt-4 p-4 bg-amber-50 rounded-xl border border-amber-200">
                {offerSent ? (
                  <div className="text-center py-2">
                    <div className="w-10 h-10 bg-[#7BAE7F] rounded-full flex items-center justify-center mx-auto mb-2">
                      <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <p className="font-semibold text-stone-800">Offer sent!</p>
                    <p className="text-sm text-stone-500">The seller will be notified</p>
                  </div>
                ) : (
                  <>
                    <label className="block text-sm font-semibold text-stone-700 mb-2">Your Offer</label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 font-medium">$</span>
                        <input
                          type="number"
                          value={offerAmount}
                          onChange={(e) => setOfferAmount(e.target.value)}
                          placeholder={String(Math.round(product.price * 0.85))}
                          className="w-full pl-7 pr-4 py-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40 text-sm"
                          min="1"
                        />
                      </div>
                      <button
                        type="submit"
                        className="px-6 py-2.5 bg-[#7BAE7F] text-white font-semibold rounded-lg hover:bg-[#6a9d6e] transition-colors flex items-center gap-1"
                      >
                        Send<ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                    {offerError && <p className="text-xs text-red-500 mt-2">{offerError}</p>}
                    <p className="text-xs text-stone-500 mt-2">Listed at ${product.price} - suggest a fair price!</p>
                  </>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
