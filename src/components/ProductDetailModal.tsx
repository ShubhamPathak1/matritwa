import React, { useState, useEffect } from 'react';
import { X, Heart, MapPin, Clock, Shield, MessageCircle, ShoppingBag, ShoppingCart, ChevronRight, Info, Check, Loader2, ArrowLeft, Phone } from 'lucide-react';
import { DbProduct, createOffer, hasExistingOffer } from '@/lib/database';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { categoryLabels } from '@/data/products';
import { buyerTotal, buyerFee, formatRs, COMMISSION_RATE } from '@/lib/pricing';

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
  const { addToCart, isInCart } = useCart();
  const inCart = isInCart(product.id);
  const [buyStep, setBuyStep] = useState<'idle' | 'choose' | 'bargain' | 'confirming' | 'done'>('idle');
  const [offerAmount, setOfferAmount] = useState('');
  const [orderSent, setOrderSent] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alreadyOffered, setAlreadyOffered] = useState(false);

  const discount = Math.round(((product.original_price - product.price) / product.original_price) * 100);

  const isOwnProduct = user?.id === product.seller_id;

  // Check if user already has a pending offer on this product
  useEffect(() => {
    if (user && !isOwnProduct) {
      hasExistingOffer(product.id, user.id)
        .then(setAlreadyOffered)
        .catch(() => {});
    }
  }, [user, product.id, isOwnProduct]);

  /** Direct purchase at listed price */
  const handleDirectBuy = async () => {
    if (!user) { onNeedAuth(); return; }
    if (isOwnProduct) { setOrderError('You cannot buy your own product'); return; }
    setOrderError('');
    setSubmitting(true);
    setBuyStep('confirming');

    try {
      await createOffer(product.id, user.id, product.price, 'direct');
      setOrderSent(true);
      setBuyStep('done');
    } catch (err: any) {
      setOrderError(err.message || 'Failed to place order');
      setBuyStep('choose');
    } finally {
      setSubmitting(false);
    }
  };

  /** Bargain offer at custom price */
  const handleSendBargain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { onNeedAuth(); return; }
    if (isOwnProduct) { setOrderError('You cannot place an offer on your own product'); return; }
    if (!offerAmount) return;
    setOrderError('');
    setSubmitting(true);

    try {
      await createOffer(product.id, user.id, parseFloat(offerAmount), 'bargain');
      setOrderSent(true);
      setBuyStep('done');
    } catch (err: any) {
      setOrderError(err.message || 'Failed to send offer');
    } finally {
      setSubmitting(false);
    }
  };

  const conditionColors: Record<string, string> = {
    'Like New': 'bg-aama-100 text-aama-700 border-aama-200',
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
                <span className="px-3 py-1.5 bg-[#FB9B8F] text-[#4A4A4A] text-xs font-bold rounded-full">{discount}% off</span>
              )}
            </div>
          </div>

          {/* Details */}
          <div className="md:w-1/2 p-6 md:p-8">
            <h2 className="text-2xl font-bold text-stone-800 mb-2">{product.title}</h2>
            <div className="flex items-baseline gap-3 mb-1">
              <span className="text-3xl font-bold text-[#F57799]">{formatRs(buyerTotal(product.price))}</span>
              <span className="text-lg text-stone-400 line-through">{formatRs(product.original_price)}</span>
            </div>
            <div className="flex items-center gap-1 mb-4">
              <Info className="w-3.5 h-3.5 text-stone-400" />
              <span className="text-xs text-stone-400">Base {formatRs(product.price)} + {COMMISSION_RATE * 100}% service & delivery fee</span>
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
                      <Shield className="w-4 h-4 text-[#FB9B8F]" />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-stone-500 mt-0.5">
                      {product.seller.mom_since && (
                        <span>Mom since {product.seller.mom_since}</span>
                      )}
                      {product.seller.phone_number && (
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {product.seller.phone_number}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-stone-500">Responds</span>
                    <p className="text-xs font-semibold text-[#F57799]">{product.seller.response_time}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="space-y-3">
              {isOwnProduct && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <Info className="w-4 h-4 text-amber-600 flex-shrink-0" />
                  <p className="text-xs text-amber-700">This is your own listing — you cannot buy your own product.</p>
                </div>
              )}
              {alreadyOffered && !isOwnProduct && (
                <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                  <Info className="w-4 h-4 text-blue-600 flex-shrink-0" />
                  <p className="text-xs text-blue-700">You already have a pending offer on this item.</p>
                </div>
              )}
              <button
                onClick={() => {
                  if (!user) { onNeedAuth(); return; }
                  if (isOwnProduct || alreadyOffered) return;
                  setBuyStep('choose');
                }}
                disabled={isOwnProduct || alreadyOffered}
                className={`w-full flex items-center justify-center gap-2 px-6 py-3.5 font-semibold rounded-xl transition-all active:scale-[0.98] ${
                  isOwnProduct || alreadyOffered
                    ? 'bg-stone-200 text-stone-400 cursor-not-allowed'
                    : 'bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white hover:shadow-lg hover:shadow-[#FB9B8F]/25'
                }`}
              >
                <ShoppingBag className="w-5 h-5" />
                {alreadyOffered ? 'Offer Already Placed' : 'Buy Item'}
              </button>

              {!isOwnProduct && (
                <button
                  onClick={() => addToCart(product)}
                  disabled={inCart || alreadyOffered}
                  className={`w-full flex items-center justify-center gap-2 px-6 py-3 font-semibold rounded-xl transition-all active:scale-[0.98] ${
                    inCart || alreadyOffered
                      ? 'bg-stone-100 text-stone-500 cursor-default'
                      : 'border-2 border-[#FB9B8F] text-[#F57799] hover:bg-[#FB9B8F]/5'
                  }`}
                >
                  <ShoppingCart className="w-5 h-5" />
                  {alreadyOffered ? 'Offer Already Placed' : inCart ? 'Already in Cart' : 'Add to Cart'}
                </button>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    if (!user) { onNeedAuth(); return; }
                    onMessageSeller(product);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-3 border-2 border-[#FB9B8F] text-[#F57799] font-semibold rounded-xl hover:bg-[#FB9B8F]/5 transition-all"
                >
                  <MessageCircle className="w-4 h-4" />Message Seller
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

            {/* Buy Flow */}
            {buyStep !== 'idle' && (
              <div className="mt-4 rounded-xl border border-stone-200 overflow-hidden">
                {/* ── Done ── */}
                {buyStep === 'done' && (
                  <div className="p-5 bg-aama-50 text-center">
                    <div className="w-12 h-12 bg-[#FB9B8F] rounded-full flex items-center justify-center mx-auto mb-3">
                      <Check className="w-6 h-6 text-white" />
                    </div>
                    <p className="font-bold text-stone-800 text-base">Order placed!</p>
                    <p className="text-sm text-stone-500 mt-1">The seller will review your request. You can track the status in your profile.</p>
                    <button onClick={onClose} className="mt-4 px-5 py-2 bg-[#FB9B8F] text-[#4A4A4A] text-sm font-semibold rounded-lg hover:bg-[#FDC3A1] transition-colors">
                      Done
                    </button>
                  </div>
                )}

                {/* ── Choose: Proceed or Bargain ── */}
                {buyStep === 'choose' && (
                  <div className="p-5 bg-stone-50 space-y-3">
                    <p className="text-sm font-semibold text-stone-700 mb-3">How would you like to buy?</p>

                    {/* Proceed at listed price */}
                    <button
                      onClick={handleDirectBuy}
                      disabled={submitting}
                      className="w-full flex items-center justify-between p-4 bg-white rounded-xl border-2 border-[#FB9B8F] hover:shadow-md transition-all group"
                    >
                      <div className="text-left">
                        <p className="font-semibold text-stone-800">Proceed to Buy</p>
                        <p className="text-xs text-stone-500 mt-0.5">Buy at listed price — {formatRs(buyerTotal(product.price))} total</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-[#F57799]">{formatRs(buyerTotal(product.price))}</span>
                        <ChevronRight className="w-5 h-5 text-[#FB9B8F] group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </button>

                    {/* Set Bargain */}
                    <button
                      onClick={() => setBuyStep('bargain')}
                      className="w-full flex items-center justify-between p-4 bg-white rounded-xl border-2 border-amber-300 hover:shadow-md transition-all group"
                    >
                      <div className="text-left">
                        <p className="font-semibold text-stone-800">Set Bargain Price</p>
                        <p className="text-xs text-stone-500 mt-0.5">Suggest your own price to the seller</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-amber-500 group-hover:translate-x-0.5 transition-transform" />
                    </button>

                    {orderError && <p className="text-xs text-red-500 bg-red-50 p-2 rounded-lg">{orderError}</p>}
                  </div>
                )}

                {/* ── Confirming (loading state for direct buy) ── */}
                {buyStep === 'confirming' && (
                  <div className="p-6 bg-stone-50 flex flex-col items-center gap-3">
                    <Loader2 className="w-8 h-8 animate-spin text-[#FB9B8F]" />
                    <p className="text-sm font-medium text-stone-600">Placing your order...</p>
                  </div>
                )}

                {/* ── Bargain Form ── */}
                {buyStep === 'bargain' && (
                  <form onSubmit={handleSendBargain} className="p-5 bg-amber-50">
                    <div className="flex items-center gap-2 mb-3">
                      <button type="button" onClick={() => setBuyStep('choose')} className="p-1 hover:bg-amber-100 rounded-lg transition-colors">
                        <ArrowLeft className="w-4 h-4 text-stone-500" />
                      </button>
                      <p className="text-sm font-semibold text-stone-700">Set Your Bargain Price</p>
                    </div>

                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500 font-medium text-sm">Rs</span>
                        <input
                          type="number"
                          value={offerAmount}
                          onChange={(e) => setOfferAmount(e.target.value)}
                          placeholder={String(Math.round(product.price * 0.85))}
                          className="w-full pl-8 pr-4 py-2.5 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 text-sm"
                          min="1"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={submitting || !offerAmount}
                        className="px-6 py-2.5 bg-[#FB9B8F] text-[#4A4A4A] font-semibold rounded-lg hover:bg-[#FDC3A1] transition-colors flex items-center gap-1 disabled:opacity-50"
                      >
                        {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send<ChevronRight className="w-4 h-4" /></>}
                      </button>
                    </div>

                    {offerAmount && parseFloat(offerAmount) > 0 && (
                      <div className="mt-2 bg-white/60 rounded-lg p-2.5 border border-amber-100 space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-stone-500">Your offer</span>
                          <span className="font-medium text-stone-700">{formatRs(parseFloat(offerAmount))}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-stone-500">Service & delivery ({COMMISSION_RATE * 100}%)</span>
                          <span className="font-medium text-stone-500">+ {formatRs(buyerFee(parseFloat(offerAmount)))}</span>
                        </div>
                        <div className="border-t border-amber-200 pt-1 flex justify-between text-xs">
                          <span className="font-semibold text-stone-700">You'll pay</span>
                          <span className="font-bold text-[#F57799]">{formatRs(buyerTotal(parseFloat(offerAmount)))}</span>
                        </div>
                      </div>
                    )}

                    {orderError && <p className="text-xs text-red-500 mt-2">{orderError}</p>}
                    <p className="text-xs text-stone-500 mt-2">Listed at {formatRs(product.price)} — suggest a fair price!</p>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
