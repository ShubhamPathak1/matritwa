import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, X, Sparkles } from 'lucide-react';

export default function AamaChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-gradient-to-br from-[#7BAE7F] to-[#5a9060] text-white rounded-full shadow-lg shadow-[#7BAE7F]/30 hover:shadow-xl hover:shadow-[#7BAE7F]/40 transition-all hover:scale-105 active:scale-95 flex items-center justify-center group"
          title="Chat with Aama AI"
        >
          <Sparkles className="w-6 h-6 group-hover:hidden" />
          <MessageCircle className="w-6 h-6 hidden group-hover:block" />
          {/* Ping animation */}
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 rounded-full animate-ping opacity-75" />
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 rounded-full" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[380px] h-[600px] bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col animate-slide-up sm:w-[380px] sm:h-[600px] max-sm:inset-4 max-sm:w-auto max-sm:h-auto max-sm:rounded-xl">
          {/* Header */}
          <div className="bg-gradient-to-r from-[#7BAE7F] to-[#5a9060] px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-white font-bold text-sm">Aama AI</h3>
                <p className="text-white/70 text-xs">Your maternal health assistant</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          </div>

          {/* Botpress iframe */}
          <div className="flex-1 relative">
            <iframe
              ref={iframeRef}
              src="https://cdn.botpress.cloud/webchat/v3.6/shareable.html?configUrl=https://files.bpcontent.cloud/2026/02/12/14/20260212143221-FLZLRR31.json"
              title="Aama AI Chatbot"
              width="100%"
              height="100%"
              className="border-none"
            />
          </div>
        </div>
      )}

      <style>{`
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .animate-slide-up { animation: slide-up 0.3s ease-out; }
      `}</style>
    </>
  );
}
