import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

export default function AamaChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  return (
    <>
      {/* Floating Action Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 pl-2 pr-5 py-2 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] rounded-full shadow-xl shadow-[#FB9B8F]/40 hover:shadow-2xl hover:shadow-[#F57799]/50 transition-all hover:scale-105 active:scale-95"
          title="Chat with Aama AI"
        >
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center overflow-hidden flex-shrink-0">
            <img src="/matritwa-logo.png" alt="Aama AI" className="w-8 h-8 object-contain" />
          </div>
          <span className="text-white font-bold text-sm whitespace-nowrap">Ask Aama AI</span>
          {/* Ping animation */}
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-white rounded-full animate-ping opacity-60" />
          <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 bg-white rounded-full" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[380px] h-[600px] bg-white rounded-2xl shadow-2xl border border-stone-200 overflow-hidden flex flex-col animate-slide-up sm:w-[380px] sm:h-[600px] max-sm:inset-4 max-sm:w-auto max-sm:h-auto max-sm:rounded-xl">
          {/* Header */}
          <div className="bg-white border-b border-[#FB9B8F]/40 px-4 py-3 flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-[#FFF7CD] rounded-xl flex items-center justify-center overflow-hidden">
                <img src="/matritwa-logo.png" alt="Aama AI" className="w-7 h-7 object-contain" />
              </div>
              <div>
                <h3 className="text-[#4A4A4A] font-bold text-sm">Aama AI</h3>
                <p className="text-[#7A7A7A] text-xs">Your maternal health assistant</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-[#FFF7CD] rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-[#4A4A4A]" />
            </button>
          </div>

          {/* Botpress iframe – clip top 40px to hide Botpress header/share button */}
          <div className="flex-1 relative bg-white overflow-hidden">
            <iframe
              ref={iframeRef}
              src="https://cdn.botpress.cloud/webchat/v3.6/shareable.html?configUrl=https://files.bpcontent.cloud/2026/02/12/14/20260212143221-FLZLRR31.json"
              title="Aama AI Chatbot"
              width="100%"
              className="border-none bg-white absolute left-0 right-0"
              style={{ backgroundColor: '#ffffff', colorScheme: 'light', top: '-40px', height: 'calc(100% + 40px)' }}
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
