import React, { useState, useEffect, useCallback } from 'react';
import { SlidersHorizontal, ChevronDown, X, Loader2, Shirt, Puzzle, Baby, HeartPulse } from 'lucide-react';
import { DbProduct, fetchProducts } from '@/lib/database';
import { categories, conditions, categoryLabels } from '@/data/products';
import { useAuth } from '@/contexts/AuthContext';
import ProductCard from './ProductCard';

const categoryIcons: Record<string, React.ReactNode> = {
  clothes: <Shirt className="w-4 h-4" />,
  toys: <Puzzle className="w-4 h-4" />,
  gear: <Baby className="w-4 h-4" />,
  maternity: <HeartPulse className="w-4 h-4" />,
};

interface ProductGridProps {
  searchQuery: string;
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
  favorites: Set<string>;
  onToggleFavorite: (id: string) => void;
  onViewProduct: (product: DbProduct) => void;
  gridRef: React.RefObject<HTMLDivElement | null>;
  refreshKey?: number;
}

export default function ProductGrid({
  searchQuery,
  selectedCategory,
  onSelectCategory,
  favorites,
  onToggleFavorite,
  onViewProduct,
  gridRef,
  refreshKey,
}: ProductGridProps) {
  const { user } = useAuth();
  const [sortBy, setSortBy] = useState<string>('newest');
  const [conditionFilter, setConditionFilter] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const [priceMin, priceMax] = priceRange !== 'all'
        ? priceRange.split('-').map(Number)
        : [undefined, undefined];

      const data = await fetchProducts({
        category: selectedCategory || undefined,
        condition: conditionFilter !== 'all' ? conditionFilter : undefined,
        search: searchQuery || undefined,
        priceMin,
        priceMax: priceMax === 999 ? undefined : priceMax,
        sortBy,
      });
      // Hide the seller's own products from their feed
      const filtered = user ? data.filter((p) => p.seller_id !== user.id) : data;
      setProducts(filtered);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoading(false);
    }
  }, [searchQuery, selectedCategory, sortBy, conditionFilter, priceRange, refreshKey, user]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const activeFilters = [
    selectedCategory ? (categoryLabels[selectedCategory] || selectedCategory) : null,
    conditionFilter !== 'all' ? conditionFilter : null,
    priceRange !== 'all'
      ? priceRange === '0-15' ? 'Under $15'
        : priceRange === '15-30' ? '$15-$30'
        : priceRange === '30-50' ? '$30-$50'
        : '$50+'
      : null,
  ].filter(Boolean);

  return (
    <section ref={gridRef} className="py-14 bg-stone-50" id="browse">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Category pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          <button
            onClick={() => onSelectCategory(null)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
              !selectedCategory
                ? 'bg-[#FB9B8F] text-white shadow-md shadow-[#FB9B8F]/25'
                : 'bg-white text-stone-600 border border-stone-200 hover:border-stone-300 hover:bg-stone-50'
            }`}
          >
            All
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(selectedCategory === cat.id ? null : cat.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                selectedCategory === cat.id
                  ? 'bg-[#FB9B8F] text-white shadow-md shadow-[#FB9B8F]/25'
                  : 'bg-white text-stone-600 border border-stone-200 hover:border-stone-300 hover:bg-stone-50'
              }`}
            >
              {categoryIcons[cat.id]}
              {cat.label}
            </button>
          ))}
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="text-3xl font-bold text-stone-800">
              {selectedCategory
                ? categoryLabels[selectedCategory] || 'Listings'
                : searchQuery
                ? `Results for "${searchQuery}"`
                : 'Featured Listings'}
            </h2>
            <p className="text-stone-500 mt-1">
              {loading ? 'Loading...' : `${products.length} items available`}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-medium transition-all ${
                showFilters || activeFilters.length > 0
                  ? 'bg-[#FB9B8F] text-[#4A4A4A] border-[#FB9B8F]'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {activeFilters.length > 0 && (
                <span className="w-5 h-5 bg-white/20 rounded-full text-xs flex items-center justify-center">
                  {activeFilters.length}
                </span>
              )}
            </button>

            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="appearance-none bg-white border border-stone-200 rounded-xl px-4 py-2.5 pr-10 text-sm font-medium text-stone-700 focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="bg-white rounded-2xl border border-stone-200 p-6 mb-8 shadow-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-3">Condition</label>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setConditionFilter('all')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                      conditionFilter === 'all' ? 'bg-[#FB9B8F] text-[#4A4A4A]' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                    }`}
                  >
                    All
                  </button>
                  {conditions.map((c) => (
                    <button
                      key={c}
                      onClick={() => setConditionFilter(conditionFilter === c ? 'all' : c)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        conditionFilter === c ? 'bg-[#FB9B8F] text-[#4A4A4A]' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-3">Price Range</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { value: 'all', label: 'All Prices' },
                    { value: '0-15', label: 'Under $15' },
                    { value: '15-30', label: '$15 - $30' },
                    { value: '30-50', label: '$30 - $50' },
                    { value: '50-999', label: '$50+' },
                  ].map((p) => (
                    <button
                      key={p.value}
                      onClick={() => setPriceRange(priceRange === p.value ? 'all' : p.value)}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        priceRange === p.value ? 'bg-[#FB9B8F] text-[#4A4A4A]' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Filter Tags */}
        {activeFilters.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {activeFilters.map((filter) => (
              <span key={filter} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FB9B8F]/10 text-[#F57799] text-sm font-medium rounded-full">
                {filter}
                <button
                  onClick={() => {
                    if (Object.values(categoryLabels).includes(filter as string)) onSelectCategory(null);
                    else if (conditions.includes(filter as any)) setConditionFilter('all');
                    else setPriceRange('all');
                  }}
                  className="hover:bg-[#FB9B8F]/20 rounded-full p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button
              onClick={() => { onSelectCategory(null); setConditionFilter('all'); setPriceRange('all'); }}
              className="text-sm text-stone-500 hover:text-stone-700 underline"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Grid */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-8 h-8 text-[#FB9B8F] animate-spin mb-3" />
            <p className="text-stone-500">Loading listings...</p>
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isFavorited={favorites.has(product.id)}
                onToggleFavorite={onToggleFavorite}
                onViewProduct={onViewProduct}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="w-20 h-20 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <SlidersHorizontal className="w-8 h-8 text-stone-400" />
            </div>
            <h3 className="text-lg font-semibold text-stone-700 mb-2">No items found</h3>
            <p className="text-stone-500 mb-4">Try adjusting your filters or search terms</p>
            <button
              onClick={() => { onSelectCategory(null); setConditionFilter('all'); setPriceRange('all'); }}
              className="px-6 py-2.5 bg-[#FB9B8F] text-[#4A4A4A] rounded-xl font-medium hover:bg-[#FDC3A1] transition-colors"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
