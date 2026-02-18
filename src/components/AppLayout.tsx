import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { DbProduct, fetchFavorites, addFavorite, removeFavorite, updateProfile } from '@/lib/database';
import { Phone, Loader2 } from 'lucide-react';
import Navbar from './Navbar';
import TrustBadges from './TrustBadges';
import ProductGrid from './ProductGrid';
import HowItWorks from './HowItWorks';
import Testimonials from './Testimonials';
import RecentlyViewed from './RecentlyViewed';
import Footer from './Footer';
import ProductDetailModal from './ProductDetailModal';
import ChatModal from './ChatModal';
import ListingModal from './ListingModal';
import FavoritesPanel from './FavoritesPanel';
import CartPanel from './CartPanel';
import AuthModal from './AuthModal';
import CareDashboard from './CareDashboard';

export type AppMode = 'care' | 'marketplace';

const AppLayout: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { totalItems } = useCart();

  const [mode, setMode] = useState<AppMode>('marketplace');
  const [phonePromptOpen, setPhonePromptOpen] = useState(false);
  const [phoneInput, setPhoneInput] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [recentlyViewed, setRecentlyViewed] = useState<DbProduct[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const [selectedProduct, setSelectedProduct] = useState<DbProduct | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatProduct, setChatProduct] = useState<DbProduct | null>(null);
  const [listingOpen, setListingOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  const gridRef = useRef<HTMLDivElement>(null);

  // Load favorites from database when user logs in
  useEffect(() => {
    if (user) {
      fetchFavorites(user.id)
        .then((ids) => setFavorites(new Set(ids)))
        .catch(console.error);
    } else {
      setFavorites(new Set());
    }
  }, [user]);

  // Show phone prompt for users who don't have a phone number yet (e.g. OAuth users)
  useEffect(() => {
    if (user && !user.phone_number) {
      // Small delay so it doesn't flash on initial load
      const timer = setTimeout(() => setPhonePromptOpen(true), 1500);
      return () => clearTimeout(timer);
    }
  }, [user]);

  const handleSavePhone = async () => {
    if (!user || !phoneInput.trim()) return;
    setSavingPhone(true);
    try {
      await updateProfile(user.id, { phone_number: phoneInput.trim() });
      await refreshUser();
      setPhonePromptOpen(false);
    } catch (err) {
      console.error('Failed to save phone:', err);
    } finally {
      setSavingPhone(false);
    }
  };


  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const handleSelectCategory = useCallback((category: string | null) => {
    setSelectedCategory(category);
  }, []);

  const handleToggleFavorite = useCallback((id: string) => {
    if (!user) {
      setAuthOpen(true);
      return;
    }
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        removeFavorite(user.id, id).catch(console.error);
      } else {
        next.add(id);
        addFavorite(user.id, id).catch(console.error);
      }
      return next;
    });
  }, [user]);

  const handleViewProduct = useCallback((product: DbProduct) => {
    setSelectedProduct(product);
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      return [product, ...filtered].slice(0, 8);
    });
  }, []);

  const handleMessageSeller = useCallback((product: DbProduct) => {
    if (!user) { setAuthOpen(true); return; }
    setSelectedProduct(null);
    setChatProduct(product);
    setChatOpen(true);
  }, [user]);

  return (
    <div className="min-h-screen bg-white">
      <Navbar
        onSearch={handleSearch}
        searchQuery={searchQuery}
        favoritesCount={favorites.size}
        unreadMessages={0}
        cartCount={totalItems}
        onOpenChat={() => { setChatProduct(null); setChatOpen(true); }}
        onOpenFavorites={() => setFavoritesOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenListing={() => setListingOpen(true)}
        onOpenAuth={() => setAuthOpen(true)}
        mode={mode}
        onModeChange={setMode}
      />

      {mode === 'care' && user ? (
        <CareDashboard />
      ) : (
        <>
          <ProductGrid
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            onSelectCategory={handleSelectCategory}
            favorites={favorites}
            onToggleFavorite={handleToggleFavorite}
            onViewProduct={handleViewProduct}
            gridRef={gridRef}
            refreshKey={refreshKey}
          />

          {/* <TrustBadges /> */}

          <HowItWorks />
          <RecentlyViewed products={recentlyViewed} onViewProduct={handleViewProduct} />
          {/* <Testimonials /> */}
          <Footer onOpenAuth={() => setAuthOpen(true)} onOpenListing={() => setListingOpen(true)} />
        </>
      )}

      {/* Modals */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          isFavorited={favorites.has(selectedProduct.id)}
          onClose={() => setSelectedProduct(null)}
          onToggleFavorite={handleToggleFavorite}
          onMessageSeller={handleMessageSeller}
          onNeedAuth={() => setAuthOpen(true)}
        />
      )}

      <ChatModal
        isOpen={chatOpen}
        onClose={() => { setChatOpen(false); setChatProduct(null); }}
        initialProduct={chatProduct}
        onNeedAuth={() => { setChatOpen(false); setAuthOpen(true); }}
      />

      <ListingModal
        isOpen={listingOpen}
        onClose={() => setListingOpen(false)}
        onNeedAuth={() => { setListingOpen(false); setAuthOpen(true); }}
        onProductCreated={() => setRefreshKey((k) => k + 1)}
      />

      <FavoritesPanel
        isOpen={favoritesOpen}
        onClose={() => setFavoritesOpen(false)}
        favorites={favorites}
        onRemoveFavorite={handleToggleFavorite}
        onViewProduct={(product) => { setFavoritesOpen(false); handleViewProduct(product); }}
        onMessageSeller={(product) => { setFavoritesOpen(false); handleMessageSeller(product); }}
      />

      <CartPanel
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        onViewProduct={(product) => { setCartOpen(false); handleViewProduct(product); }}
        onNeedAuth={() => { setCartOpen(false); setAuthOpen(true); }}
      />

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />

      {/* Phone Number Prompt (for OAuth / users without phone) — mandatory */}
      {phonePromptOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl max-w-sm w-full shadow-2xl p-6 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="w-14 h-14 bg-[#FB9B8F]/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <Phone className="w-7 h-7 text-[#F57799]" />
            </div>
            <h3 className="text-lg font-bold text-stone-800">Phone number required</h3>
            <p className="text-sm text-stone-500 mt-1 mb-4">
              Please add your phone number to continue. This is required so buyers and sellers can reach you.
            </p>
            <input
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="e.g. 98XXXXXXXX"
              className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm text-center focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 mb-3"
            />
            <button
              onClick={handleSavePhone}
              disabled={!phoneInput.trim() || savingPhone}
              className="w-full py-3 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white font-semibold rounded-xl hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {savingPhone && <Loader2 className="w-4 h-4 animate-spin" />}
              Save & Continue
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
        .animate-slide-in { animation: slideIn 0.3s ease-out; }
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      `}</style>
    </div>
  );
};

export default AppLayout;
