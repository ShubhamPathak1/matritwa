import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Heart, MessageCircle, Plus, User, Menu, X, ShoppingBag, LogOut, HeartPulse, Store, Tag } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchPendingOfferCount } from '@/lib/database';
import type { AppMode } from './AppLayout';

interface NavbarProps {
  onSearch: (query: string) => void;
  searchQuery: string;
  favoritesCount: number;
  unreadMessages: number;
  onOpenChat: () => void;
  onOpenFavorites: () => void;
  onOpenListing: () => void;
  onOpenAuth: () => void;
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export default function Navbar({
  onSearch, searchQuery, favoritesCount, unreadMessages,
  onOpenChat, onOpenFavorites, onOpenListing, onOpenAuth,
  mode, onModeChange,
}: NavbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingOffers, setPendingOffers] = useState(0);

  useEffect(() => {
    if (user) {
      fetchPendingOfferCount(user.id).then(setPendingOffers).catch(console.error);
    }
  }, [user]);

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="w-9 h-9 bg-gradient-to-br from-[#FB9B8F] to-[#F57799] rounded-xl flex items-center justify-center shadow-sm">
              <ShoppingBag className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold bg-gradient-to-r from-[#F57799] to-[#FB9B8F] bg-clip-text text-transparent">Matritwa</span>
          </div>

          {/* Mode Toggle */}
          {user && (
            <div className="hidden sm:flex items-center bg-stone-100 rounded-full p-1 ml-4">
              <button
                onClick={() => onModeChange('care')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  mode === 'care'
                    ? 'bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white shadow-sm'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                Care
              </button>
              <button
                onClick={() => onModeChange('marketplace')}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  mode === 'marketplace'
                    ? 'bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white shadow-sm'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                Marketplace
              </button>
            </div>
          )}

          <div className="hidden md:flex flex-1 max-w-xl mx-8">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
              <input type="text" placeholder="Search baby clothes, toys, gear..." value={searchQuery} onChange={(e) => onSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 focus:border-[#FB9B8F] transition-all placeholder:text-stone-400" />
            </div>
          </div>

          <div className="hidden md:flex items-center gap-1">
            <button onClick={onOpenFavorites} className="relative p-2.5 rounded-xl hover:bg-stone-100 transition-colors group" title="Favorites">
              <Heart className="w-5 h-5 text-stone-500 group-hover:text-rose-500 transition-colors" />
              {favoritesCount > 0 && <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{favoritesCount}</span>}
            </button>
            <button onClick={onOpenChat} className="relative p-2.5 rounded-xl hover:bg-stone-100 transition-colors group" title="Messages">
              <MessageCircle className="w-5 h-5 text-stone-500 group-hover:text-[#FB9B8F] transition-colors" />
              {unreadMessages > 0 && <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-[#FB9B8F] text-[#4A4A4A] text-[10px] font-bold rounded-full flex items-center justify-center">{unreadMessages}</span>}
            </button>
            <button onClick={onOpenListing} className="ml-2 flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white text-sm font-semibold rounded-full hover:shadow-lg hover:shadow-[#FB9B8F]/25 transition-all active:scale-95">
              <Plus className="w-4 h-4" />Sell Item
            </button>
            {user ? (
              <div className="ml-1 flex items-center gap-2">
                <button onClick={() => navigate('/profile')} className="relative p-2.5 rounded-xl hover:bg-stone-100 transition-colors group" title="Offers">
                  <Tag className="w-5 h-5 text-stone-500 group-hover:text-[#FB9B8F] transition-colors" />
                  {pendingOffers > 0 && <span className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-amber-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">{pendingOffers}</span>}
                </button>
                <button onClick={() => navigate('/profile')} className="flex items-center gap-2 px-3 py-1.5 bg-stone-50 rounded-full border border-stone-200 hover:bg-stone-100 transition-colors" title="View Profile">
                  <img src={user.avatar_url} alt={user.name} className="w-6 h-6 rounded-full object-cover" />
                  <span className="text-sm font-medium text-stone-700 max-w-[100px] truncate">{user.name}</span>
                </button>
                <button onClick={logout} className="p-2 rounded-xl hover:bg-stone-100 transition-colors" title="Sign Out">
                  <LogOut className="w-4 h-4 text-stone-500" />
                </button>
              </div>
            ) : (
              <button onClick={onOpenAuth} className="ml-1 p-2.5 rounded-xl hover:bg-stone-100 transition-colors group" title="Sign In">
                <User className="w-5 h-5 text-stone-500 group-hover:text-stone-700 transition-colors" />
              </button>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <button onClick={onOpenChat} className="relative p-2 rounded-lg hover:bg-stone-100">
              <MessageCircle className="w-5 h-5 text-stone-500" />
              {unreadMessages > 0 && <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#FB9B8F] text-[#4A4A4A] text-[9px] font-bold rounded-full flex items-center justify-center">{unreadMessages}</span>}
            </button>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-lg hover:bg-stone-100">
              {mobileMenuOpen ? <X className="w-5 h-5 text-stone-600" /> : <Menu className="w-5 h-5 text-stone-600" />}
            </button>
          </div>
        </div>

        <div className="md:hidden pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
            <input type="text" placeholder="Search baby items..." value={searchQuery} onChange={(e) => onSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-stone-50 border border-stone-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 focus:border-[#FB9B8F] transition-all" />
          </div>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-stone-100 shadow-lg">
          <div className="px-4 py-3 space-y-1">
            {/* Mobile Mode Toggle */}
            {user && (
              <div className="flex items-center bg-stone-100 rounded-xl p-1 mb-3">
                <button
                  onClick={() => { onModeChange('care'); setMobileMenuOpen(false); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                    mode === 'care'
                      ? 'bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white shadow-sm'
                      : 'text-stone-500'
                  }`}
                >
                  <HeartPulse className="w-4 h-4" />
                  Care Mode
                </button>
                <button
                  onClick={() => { onModeChange('marketplace'); setMobileMenuOpen(false); }}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                    mode === 'marketplace'
                      ? 'bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white shadow-sm'
                      : 'text-stone-500'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  Marketplace
                </button>
              </div>
            )}
            {user && (
              <button onClick={() => { navigate('/profile'); setMobileMenuOpen(false); }} className="flex items-center gap-3 w-full px-3 py-3 mb-2 bg-stone-50 rounded-xl hover:bg-stone-100 transition-colors text-left">
                <img src={user.avatar_url} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                <div>
                  <p className="text-sm font-semibold text-stone-800">{user.name}</p>
                  <p className="text-xs text-stone-500">View Profile</p>
                </div>
              </button>
            )}
            <button onClick={() => { onOpenFavorites(); setMobileMenuOpen(false); }} className="flex items-center gap-3 w-full px-3 py-3 rounded-xl hover:bg-stone-50 transition-colors">
              <Heart className="w-5 h-5 text-rose-500" /><span className="text-sm font-medium text-stone-700">Favorites</span>
              {favoritesCount > 0 && <span className="ml-auto bg-rose-100 text-rose-600 text-xs font-bold px-2 py-0.5 rounded-full">{favoritesCount}</span>}
            </button>
            {user && (
              <button onClick={() => { navigate('/profile'); setMobileMenuOpen(false); }} className="flex items-center gap-3 w-full px-3 py-3 rounded-xl hover:bg-stone-50 transition-colors">
                <Tag className="w-5 h-5 text-amber-500" /><span className="text-sm font-medium text-stone-700">Offers</span>
                {pendingOffers > 0 && <span className="ml-auto bg-amber-100 text-amber-700 text-xs font-bold px-2 py-0.5 rounded-full">{pendingOffers}</span>}
              </button>
            )}
            <button onClick={() => { onOpenListing(); setMobileMenuOpen(false); }} className="flex items-center gap-3 w-full px-3 py-3 rounded-xl hover:bg-stone-50 transition-colors">
              <Plus className="w-5 h-5 text-[#FB9B8F]" /><span className="text-sm font-medium text-stone-700">Sell an Item</span>
            </button>
            {user ? (
              <button onClick={() => { logout(); setMobileMenuOpen(false); }} className="flex items-center gap-3 w-full px-3 py-3 rounded-xl hover:bg-stone-50 transition-colors">
                <LogOut className="w-5 h-5 text-stone-500" /><span className="text-sm font-medium text-stone-700">Sign Out</span>
              </button>
            ) : (
              <button onClick={() => { onOpenAuth(); setMobileMenuOpen(false); }} className="flex items-center gap-3 w-full px-3 py-3 rounded-xl hover:bg-stone-50 transition-colors">
                <User className="w-5 h-5 text-stone-500" /><span className="text-sm font-medium text-stone-700">Sign In / Sign Up</span>
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
