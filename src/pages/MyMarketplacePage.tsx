import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { DbProduct, fetchProduct } from '@/lib/database';
import { ArrowLeft, Store, Package, Tag, ShoppingBag } from 'lucide-react';
import MyListingsPanel from '@/components/MyListingsPanel';
import OffersPanel from '@/components/OffersPanel';
import MyOrdersPanel from '@/components/MyOrdersPanel';
import ChatModal from '@/components/ChatModal';

export default function MyMarketplacePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  /* chat state for seller → buyer messaging */
  const [chatOpen, setChatOpen] = useState(false);
  const [chatProduct, setChatProduct] = useState<DbProduct | null>(null);
  const [chatBuyerId, setChatBuyerId] = useState<string | null>(null);

  const handleMessageBuyer = async (productId: string, buyerId: string) => {
    try {
      const product = await fetchProduct(productId);
      setChatProduct(product);
      setChatBuyerId(buyerId);
      setChatOpen(true);
    } catch (err) {
      console.error('Failed to open chat:', err);
    }
  };

  if (!user) {
    navigate('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF7CD] via-white to-[#fdf2f8]">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <button onClick={() => navigate('/')} className="p-2 -ml-2 rounded-xl hover:bg-stone-100 transition-colors">
            <ArrowLeft className="w-5 h-5 text-stone-600" />
          </button>
          <Store className="w-5 h-5 text-[#FB9B8F]" />
          <h1 className="text-lg font-bold text-stone-800">My Marketplace</h1>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl shadow-sm border border-stone-100 p-4 text-center">
            <Package className="w-5 h-5 text-[#FB9B8F] mx-auto mb-1" />
            <p className="text-xs font-medium text-stone-400">Listings</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-stone-100 p-4 text-center">
            <Tag className="w-5 h-5 text-amber-500 mx-auto mb-1" />
            <p className="text-xs font-medium text-stone-400">Buyer Requests</p>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-stone-100 p-4 text-center">
            <ShoppingBag className="w-5 h-5 text-blue-500 mx-auto mb-1" />
            <p className="text-xs font-medium text-stone-400">My Orders</p>
          </div>
        </div>

        {/* ─── My Listings ─── */}
        <MyListingsPanel />

        {/* ─── Offers Received ─── */}
        <OffersPanel onMessageBuyer={handleMessageBuyer} />

        {/* ─── My Orders ─── */}
        <MyOrdersPanel />
      </div>

      {/* Chat Modal for seller → buyer messaging */}
      <ChatModal
        isOpen={chatOpen}
        onClose={() => { setChatOpen(false); setChatProduct(null); setChatBuyerId(null); }}
        initialProduct={chatProduct}
        initialBuyerId={chatBuyerId}
        onNeedAuth={() => setChatOpen(false)}
      />
    </div>
  );
}
