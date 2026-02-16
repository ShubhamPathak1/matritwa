import React from 'react';
import { Heart, MapPin, Clock, ShoppingCart } from 'lucide-react';
import { DbProduct } from '@/lib/database';
import { buyerTotal, formatRs } from '@/lib/pricing';
import { useCart } from '@/contexts/CartContext';

interface ProductCardProps {
  product: DbProduct;
  isFavorited: boolean;
  onToggleFavorite: (id: string) => void;
  onViewProduct: (product: DbProduct) => void;
}

const conditionColors: Record<string, string> = {
  'Like New': 'bg-aama-100 text-aama-700',
  'Gently Used': 'bg-amber-100 text-amber-700',
  'Well-Loved': 'bg-rose-100 text-rose-700',
};

function daysAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  return days < 1 ? 'Today' : `${days}d ago`;
}

export default function ProductCard({ product, isFavorited, onToggleFavorite, onViewProduct }: ProductCardProps) {
  const { addToCart, isInCart } = useCart();
  const inCart = isInCart(product.id);
  const discount = Math.round(((product.original_price - product.price) / product.original_price) * 100);

  return (
    <div
      className="group bg-white rounded-2xl overflow-hidden border border-stone-100 hover:border-stone-200 shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer hover:-translate-y-1"
      onClick={() => onViewProduct(product)}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-stone-100">
        <img
          src={product.image_url}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(product.id);
          }}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
            isFavorited
              ? 'bg-rose-500 shadow-lg shadow-rose-500/30'
              : 'bg-white/90 backdrop-blur-sm hover:bg-white shadow-md'
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorited ? 'text-white fill-white' : 'text-stone-500'
            }`}
          />
        </button>

        {discount > 40 && (
          <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#FB9B8F] text-[#4A4A4A] text-xs font-bold rounded-full shadow-sm">
            {discount}% off
          </div>
        )}

        <div className={`absolute bottom-3 left-3 px-2.5 py-1 text-xs font-semibold rounded-full ${conditionColors[product.condition] || 'bg-stone-100 text-stone-600'}`}>
          {product.condition}
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-stone-800 text-sm leading-snug mb-2 line-clamp-2 group-hover:text-[#F57799] transition-colors">
          {product.title}
        </h3>

        <div className="flex items-baseline gap-2 mb-3">
          <span className="text-lg font-bold text-[#F57799]">{formatRs(buyerTotal(product.price))}</span>
          <span className="text-sm text-stone-400 line-through">{formatRs(product.original_price)}</span>
        </div>

        {(product.size || product.age_range) && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {product.size && (
              <span className="px-2 py-0.5 bg-stone-100 text-stone-600 text-xs rounded-md font-medium">
                {product.size}
              </span>
            )}
            {product.age_range && (
              <span className="px-2 py-0.5 bg-stone-100 text-stone-600 text-xs rounded-md font-medium">
                {product.age_range}
              </span>
            )}
          </div>
        )}

        {/* Seller Info */}
        {product.seller && (
          <div className="flex items-center gap-2 pt-3 border-t border-stone-100">
            <img
              src={product.seller.avatar_url}
              alt={product.seller.name}
              className="w-6 h-6 rounded-full object-cover"
            />
            <div className="flex-1 min-w-0">
              <span className="text-xs font-medium text-stone-700 truncate block">{product.seller.name}</span>
            </div>

          </div>
        )}

        <div className="flex items-center gap-3 mt-2 text-xs text-stone-400">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            {product.location}
          </span>
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {daysAgo(product.created_at)}
          </span>
        </div>

        {/* Add to Cart */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            addToCart(product);
          }}
          className={`mt-3 w-full flex items-center justify-center gap-2 py-2 rounded-xl text-sm font-semibold transition-all active:scale-[0.97] ${
            inCart
              ? 'bg-stone-100 text-stone-500 cursor-default'
              : 'bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white hover:shadow-md hover:shadow-[#FB9B8F]/25'
          }`}
          disabled={inCart}
        >
          <ShoppingCart className="w-4 h-4" />
          {inCart ? 'In Cart' : 'Add to Cart'}
        </button>
      </div>
    </div>
  );
}
