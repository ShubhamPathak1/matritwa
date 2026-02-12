import React from 'react';
import { Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import { DbProduct } from '@/lib/database';
import { buyerTotal, formatRs } from '@/lib/pricing';

interface RecentlyViewedProps {
  products: DbProduct[];
  onViewProduct: (product: DbProduct) => void;
}

export default function RecentlyViewed({ products, onViewProduct }: RecentlyViewedProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = 280;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  if (products.length === 0) return null;

  return (
    <section className="py-10 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-stone-400" />
            <h3 className="text-lg font-bold text-stone-800">Recently Viewed</h3>
          </div>
          <div className="flex gap-2">
            <button onClick={() => scroll('left')} className="w-8 h-8 bg-stone-100 hover:bg-stone-200 rounded-lg flex items-center justify-center transition-colors">
              <ChevronLeft className="w-4 h-4 text-stone-600" />
            </button>
            <button onClick={() => scroll('right')} className="w-8 h-8 bg-stone-100 hover:bg-stone-200 rounded-lg flex items-center justify-center transition-colors">
              <ChevronRight className="w-4 h-4 text-stone-600" />
            </button>
          </div>
        </div>

        <div ref={scrollRef} className="flex gap-4 overflow-x-auto pb-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
          {products.map((product) => (
            <button key={product.id} onClick={() => onViewProduct(product)} className="flex-shrink-0 w-44 group text-left">
              <div className="w-44 h-44 rounded-xl overflow-hidden bg-stone-100 mb-2">
                <img src={product.image_url} alt={product.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              </div>
              <p className="text-sm font-medium text-stone-700 truncate group-hover:text-[#5a9060] transition-colors">{product.title}</p>
              <p className="text-sm font-bold text-[#5a9060]">{formatRs(buyerTotal(product.price))}</p>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
