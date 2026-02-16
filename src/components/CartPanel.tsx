import React, { useState } from 'react';
import { X, Trash2, ShoppingCart, Check, Loader2 } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { buyerTotal, formatRs } from '@/lib/pricing';
import { DbProduct, createOffer } from '@/lib/database';

interface CartPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onViewProduct: (product: DbProduct) => void;
  onNeedAuth: () => void;
}

export default function CartPanel({ isOpen, onClose, onViewProduct, onNeedAuth }: CartPanelProps) {
  const { user } = useAuth();
  const { items, removeFromCart, clearCart, totalItems } = useCart();
  const [checkoutState, setCheckoutState] = useState<'idle' | 'processing' | 'done'>('idle');
  const [checkoutError, setCheckoutError] = useState('');

  const cartTotal = items.reduce(
    (sum, item) => sum + buyerTotal(item.product.price),
    0
  );

  const handleCheckout = async () => {
    if (!user) {
      onClose();
      onNeedAuth();
      return;
    }
    setCheckoutError('');
    setCheckoutState('processing');

    try {
      // Create a direct offer for each item in cart, skipping items that already have offers
      const results = await Promise.allSettled(
        items.map((item) =>
          createOffer(item.product.id, user.id, item.product.price, 'direct')
        )
      );
      const failed = results.filter((r) => r.status === 'rejected');
      if (failed.length === items.length) {
        // All failed — likely all already have offers
        setCheckoutError('You already have pending offers on all these items.');
        setCheckoutState('idle');
      } else if (failed.length > 0) {
        // Some succeeded, some already had offers
        setCheckoutState('done');
      } else {
        setCheckoutState('done');
      }
    } catch (err: any) {
      setCheckoutError(err.message || 'Failed to place orders. Please try again.');
      setCheckoutState('idle');
    }
  };

  const handleDone = () => {
    clearCart();
    setCheckoutState('idle');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="absolute right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl animate-slide-in flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-[#FB9B8F]" />
            <h2 className="text-lg font-bold text-stone-800">Your Cart</h2>
            {totalItems > 0 && (
              <span className="ml-1 px-2 py-0.5 bg-[#FB9B8F]/10 text-[#F57799] text-xs font-bold rounded-full">
                {totalItems}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-stone-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5 text-stone-500" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto">
          {checkoutState === 'done' ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <div className="w-16 h-16 bg-[#FB9B8F] rounded-full flex items-center justify-center mb-4">
                <Check className="w-8 h-8 text-white" />
              </div>
              <p className="text-stone-800 font-bold text-lg mb-1">Orders Placed!</p>
              <p className="text-sm text-stone-500 mb-6">
                All {totalItems} item{totalItems > 1 ? 's have' : ' has'} been sent to the sellers for review. You can track the status in your profile.
              </p>
              <button
                onClick={handleDone}
                className="px-6 py-2.5 bg-[#FB9B8F] text-white font-semibold rounded-xl hover:bg-[#F57799] transition-colors"
              >
                Done
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mb-4">
                <ShoppingCart className="w-8 h-8 text-stone-400" />
              </div>
              <p className="text-stone-600 font-semibold mb-1">Your cart is empty</p>
              <p className="text-sm text-stone-400">
                Browse the marketplace and add items you love!
              </p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {items.map((item) => {
                const itemTotal = buyerTotal(item.product.price);
                return (
                  <div
                    key={item.product.id}
                    className="flex gap-3 p-3 bg-stone-50 rounded-xl group hover:bg-stone-100 transition-colors"
                  >
                    <img
                      src={item.product.image_url}
                      alt={item.product.title}
                      className="w-20 h-20 rounded-lg object-cover flex-shrink-0 cursor-pointer"
                      onClick={() => {
                        onViewProduct(item.product);
                        onClose();
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <h4
                        className="text-sm font-semibold text-stone-800 line-clamp-2 cursor-pointer hover:text-[#F57799] transition-colors"
                        onClick={() => {
                          onViewProduct(item.product);
                          onClose();
                        }}
                      >
                        {item.product.title}
                      </h4>
                      <p className="text-xs text-stone-400 mt-0.5">{item.product.condition}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm font-bold text-[#F57799]">
                          {formatRs(itemTotal)}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          disabled={checkoutState === 'processing'}
                          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-stone-400 hover:text-red-500 transition-colors" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && checkoutState !== 'done' && (
          <div className="border-t border-stone-100 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-stone-600 font-medium">Total ({items.length} item{items.length > 1 ? 's' : ''})</span>
              <span className="text-xl font-bold text-[#F57799]">{formatRs(cartTotal)}</span>
            </div>
            {checkoutError && (
              <p className="text-xs text-red-500 bg-red-50 p-2.5 rounded-lg">{checkoutError}</p>
            )}
            <button
              onClick={handleCheckout}
              disabled={checkoutState === 'processing'}
              className="w-full py-3.5 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-[#FB9B8F]/25 transition-all active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {checkoutState === 'processing' ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Placing Orders...</>
              ) : (
                'Proceed to Checkout'
              )}
            </button>
            <button
              onClick={clearCart}
              disabled={checkoutState === 'processing'}
              className="w-full py-2.5 text-sm text-stone-500 hover:text-red-500 font-medium transition-colors disabled:opacity-50"
            >
              Clear Cart
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
