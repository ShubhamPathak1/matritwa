import React from 'react';
import { ShoppingBag, Facebook, Instagram, Twitter, Youtube } from 'lucide-react';

interface FooterProps {
  onOpenAuth: () => void;
  onOpenListing: () => void;
}

export default function Footer({ onOpenAuth, onOpenListing }: FooterProps) {
  const currentYear = new Date().getFullYear();

  const footerLinks = {
    'Shop': [
      { label: 'Baby Clothes', action: () => {} },
      { label: 'Toys & Books', action: () => {} },
      { label: 'Gear & Equipment', action: () => {} },
      { label: 'Maternity & Nursing', action: () => {} },
      { label: 'New Arrivals', action: () => {} },
    ],
    'Sell': [
      { label: 'Start Selling', action: onOpenListing },
      { label: 'Seller Guide', action: () => {} },
      { label: 'Pricing Tips', action: () => {} },
      { label: 'Photography Tips', action: () => {} },
      { label: 'Shipping Guide', action: () => {} },
    ],
    'Community': [
      { label: 'Mom Stories', action: () => {} },
      { label: 'Parenting Blog', action: () => {} },
      { label: 'Local Groups', action: () => {} },
      { label: 'Safety Tips', action: () => {} },
      { label: 'Sustainability', action: () => {} },
    ],
    'Support': [
      { label: 'Help Center', action: () => {} },
      { label: 'Contact Us', action: () => {} },
      { label: 'Trust & Safety', action: () => {} },
      { label: 'Report an Issue', action: () => {} },
      { label: 'FAQs', action: () => {} },
    ],
  };

  return (
    <footer className="bg-stone-900 text-stone-300">
      {/* Main Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
          {/* Brand */}
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 bg-gradient-to-br from-[#7BAE7F] to-[#5a9060] rounded-xl flex items-center justify-center">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">TinyTrade</span>
            </div>
            <p className="text-sm text-stone-400 leading-relaxed mb-5 max-w-xs">
              The trusted marketplace where moms buy and sell gently used baby items. Sustainable, affordable, and community-driven.
            </p>
            <div className="flex gap-3">
              {[Facebook, Instagram, Twitter, Youtube].map((Icon, i) => (
                <button
                  key={i}
                  className="w-9 h-9 bg-stone-800 hover:bg-[#7BAE7F] rounded-lg flex items-center justify-center transition-colors group"
                >
                  <Icon className="w-4 h-4 text-stone-400 group-hover:text-white transition-colors" />
                </button>
              ))}
            </div>
          </div>

          {/* Links */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="font-semibold text-white text-sm mb-4">{title}</h4>
              <ul className="space-y-2.5">
                {links.map((link) => (
                  <li key={link.label}>
                    <button
                      onClick={link.action}
                      className="text-sm text-stone-400 hover:text-[#7BAE7F] transition-colors"
                    >
                      {link.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-stone-500">
            &copy; {currentYear} TinyTrade. All rights reserved.
          </p>
          <div className="flex gap-5 text-xs text-stone-500">
            <button className="hover:text-stone-300 transition-colors">Privacy Policy</button>
            <button className="hover:text-stone-300 transition-colors">Terms of Service</button>
            <button className="hover:text-stone-300 transition-colors">Cookie Policy</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
