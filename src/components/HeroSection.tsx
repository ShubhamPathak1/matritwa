import React from 'react';
import { Search, ArrowRight, Sparkles } from 'lucide-react';
import { HERO_IMAGE } from '../data/products';

interface HeroSectionProps {
  onSearch: (query: string) => void;
  onBrowse: () => void;
  onSell: () => void;
}

export default function HeroSection({ onSearch, onBrowse, onSell }: HeroSectionProps) {
  const [heroSearch, setHeroSearch] = React.useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(heroSearch);
    onBrowse();
  };

  return (
    <section className="relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <img
          src={HERO_IMAGE}
          alt="Cozy nursery"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2d4a30]/90 via-[#2d4a30]/70 to-[#2d4a30]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2d4a30]/60 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28 lg:py-36">
        <div className="max-w-2xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/15 backdrop-blur-md rounded-full border border-white/20 mb-6">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span className="text-sm font-medium text-white/90">Trusted by 10,000+ moms nationwide</span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight mb-4">
            Pass It Forward,
            <br />
            <span className="bg-gradient-to-r from-amber-200 to-orange-200 bg-clip-text text-transparent">
              With Love
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-xl text-white/80 mb-8 leading-relaxed max-w-lg">
            The community marketplace where moms buy and sell gently used baby items. Give beloved belongings a second life.
          </p>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="mb-6">
            <div className="flex bg-white rounded-2xl shadow-2xl shadow-black/20 overflow-hidden max-w-lg">
              <div className="flex-1 flex items-center px-4">
                <Search className="w-5 h-5 text-stone-400 flex-shrink-0" />
                <input
                  type="text"
                  placeholder="What are you looking for?"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  className="flex-1 px-3 py-4 text-stone-700 placeholder:text-stone-400 focus:outline-none text-sm sm:text-base"
                />
              </div>
              <button
                type="submit"
                className="px-6 sm:px-8 bg-gradient-to-r from-[#7BAE7F] to-[#5a9060] text-white font-semibold hover:shadow-lg transition-all active:scale-95 flex items-center gap-2"
              >
                <span className="hidden sm:inline">Search</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* CTAs */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={onBrowse}
              className="px-6 py-3 bg-white text-[#2d4a30] font-semibold rounded-xl hover:bg-white/90 transition-all shadow-lg active:scale-95"
            >
              Browse Items
            </button>
            <button
              onClick={onSell}
              className="px-6 py-3 bg-white/15 backdrop-blur-md text-white font-semibold rounded-xl border border-white/25 hover:bg-white/25 transition-all active:scale-95"
            >
              Start Selling
            </button>
          </div>

          {/* Stats */}
          <div className="flex gap-8 mt-10">
            {[
              { value: '50K+', label: 'Items Listed' },
              { value: '10K+', label: 'Happy Moms' },
              { value: '$2M+', label: 'Saved by Families' },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-2xl font-bold text-white">{stat.value}</div>
                <div className="text-sm text-white/60">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
