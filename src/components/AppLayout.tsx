import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { DbProduct, fetchFavorites, addFavorite, removeFavorite, createHealthProfile } from '@/lib/database';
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
import HealthQuestionnaire, { HealthAnswers } from './HealthQuestionnaire';
import CareDashboard from './CareDashboard';

export type AppMode = 'care' | 'marketplace';

const AppLayout: React.FC = () => {
  const { user, needsOnboarding, completeOnboarding } = useAuth();
  const { totalItems } = useCart();

  const [mode, setMode] = useState<AppMode>('marketplace');
  const [onboardingLoading, setOnboardingLoading] = useState(false);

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

  const handleOnboardingComplete = useCallback(async (answers: HealthAnswers) => {
    if (!user) return;
    setOnboardingLoading(true);
    try {
      await createHealthProfile(user.id, {
        stage: answers.stage,
        due_date: answers.due_date || undefined,
        baby_dob: answers.baby_dob || undefined,
        num_children: answers.num_children,
        health_conditions: answers.health_conditions,
        blood_type: answers.blood_type,
        allergies: answers.allergies,
        doctor_name: answers.doctor_name,
        hospital: answers.hospital,
        emergency_contact: answers.emergency_contact,
        location: answers.location,
      });
    } catch (err) {
      console.error('Onboarding error:', err);
    } finally {
      // Always transition past the questionnaire, even if DB save failed
      completeOnboarding();
      setOnboardingLoading(false);
    }
  }, [user, completeOnboarding]);

  // Show health questionnaire for users who haven't onboarded
  if (user && needsOnboarding) {
    return (
      <HealthQuestionnaire
        userName={user.name}
        onComplete={handleOnboardingComplete}
        loading={onboardingLoading}
      />
    );
  }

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

          <TrustBadges />

          <HowItWorks />
          <RecentlyViewed products={recentlyViewed} onViewProduct={handleViewProduct} />
          <Testimonials />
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
