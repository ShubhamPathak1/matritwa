import React, { useState, useEffect } from 'react';
import { X, Heart, Trash2, MessageCircle, Loader2 } from 'lucide-react';
import { DbProduct, fetchProducts } from '@/lib/database';
import { buyerTotal, formatRs } from '@/lib/pricing';

interface FavoritesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  favorites: Set<string>;
  onRemoveFavorite: (id: string) => void;
  onViewProduct: (product: DbProduct) => void;
  onMessageSeller: (product: DbProduct) => void;
}

export default function FavoritesPanel({
  isOpen,
  onClose,
  favorites,
  onRemoveFavorite,
  onViewProduct,
  onMessageSeller,
}: FavoritesPanelProps) {
  const [favoriteProducts, setFavoriteProducts] = useState<DbProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || favorites.size === 0) {
      setFavoriteProducts([]);
      return;
    }
    setLoading(true);
    fetchProducts()
      .then((all) => {
        setFavoriteProducts(all.filter((p) => favorites.has(p.id)));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [isOpen, favorites]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div
        className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl flex flex-col animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
            <h3 className="text-lg font-bold text-stone-800">My Favorites</h3>
            <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-xs font-bold rounded-full">{favorites.size}</span>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-stone-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-stone-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-6 h-6 text-[#FB9B8F] animate-spin" />
            </div>
          ) : favoriteProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-8">
              <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mb-4">
                <Heart className="w-8 h-8 text-rose-300" />
              </div>
              <h3 className="text-lg font-semibold text-stone-700 mb-2">No favorites yet</h3>
              <p className="text-sm text-stone-500">Tap the heart icon on any item to save it here for later!</p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {favoriteProducts.map((product) => (
                <div key={product.id} className="flex gap-4 p-3 bg-stone-50 rounded-2xl hover:bg-stone-100 transition-colors group">
                  <button onClick={() => onViewProduct(product)} className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0">
                    <img src={product.image_url} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <button onClick={() => onViewProduct(product)} className="text-sm font-semibold text-stone-800 hover:text-[#F57799] transition-colors text-left line-clamp-2">
                      {product.title}
                    </button>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-base font-bold text-[#F57799]">{formatRs(buyerTotal(product.price))}</span>
                      <span className="text-xs text-stone-400 line-through">{formatRs(product.original_price)}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button onClick={() => onMessageSeller(product)} className="flex items-center gap-1 px-3 py-1.5 bg-[#FB9B8F] text-[#4A4A4A] text-xs font-medium rounded-lg hover:bg-[#FDC3A1] transition-colors">
                        <MessageCircle className="w-3 h-3" />Message
                      </button>
                      <button onClick={() => onRemoveFavorite(product.id)} className="flex items-center gap-1 px-3 py-1.5 bg-white text-stone-500 text-xs font-medium rounded-lg border border-stone-200 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-200 transition-colors">
                        <Trash2 className="w-3 h-3" />Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
