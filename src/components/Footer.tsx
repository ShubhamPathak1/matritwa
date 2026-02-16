import React from 'react';
import { Facebook, Instagram, Twitter, Youtube } from 'lucide-react';

interface FooterProps {
  onOpenAuth: () => void;
  onOpenListing: () => void;
}

export default function Footer({ onOpenAuth, onOpenListing }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-stone-900 text-stone-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8">
          {/* Brand */}
          <div className="flex flex-col items-center md:items-start gap-4">
            <div className="flex items-center gap-2">
              <img src="/matritwa-logo.png" alt="Matritwa" className="w-9 h-9 rounded-xl object-contain" />
              <span className="text-xl font-bold text-white">Matritwa</span>
            </div>
            <div className="flex gap-3">
              {[Facebook, Instagram, Twitter, Youtube].map((Icon, i) => (
                <button
                  key={i}
                  className="w-9 h-9 bg-stone-800 hover:bg-[#FB9B8F] rounded-lg flex items-center justify-center transition-colors group"
                >
                  <Icon className="w-4 h-4 text-stone-400 group-hover:text-white transition-colors" />
                </button>
              ))}
            </div>
          </div>

          {/* Links */}
          <div className="flex flex-wrap justify-center gap-6 text-sm">
            <button className="text-stone-400 hover:text-[#FB9B8F] transition-colors">Contact Us</button>
            <button className="text-stone-400 hover:text-[#FB9B8F] transition-colors">Help Center</button>
            <button className="text-stone-400 hover:text-[#FB9B8F] transition-colors">Report an Issue</button>
            <button className="text-stone-400 hover:text-[#FB9B8F] transition-colors">Privacy Policy</button>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 text-center">
          <p className="text-xs text-stone-500">
            &copy; {currentYear} Matritwa. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
