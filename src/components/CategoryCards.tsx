import React from 'react';
import { Shirt, Puzzle, Baby, HeartPulse } from 'lucide-react';
import { categories } from '../data/products';

interface CategoryCardsProps {
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
}

const iconMap: Record<string, React.ReactNode> = {
  clothes: <Shirt className="w-7 h-7" />,
  toys: <Puzzle className="w-7 h-7" />,
  gear: <Baby className="w-7 h-7" />,
  maternity: <HeartPulse className="w-7 h-7" />,
};

export default function CategoryCards({ selectedCategory, onSelectCategory }: CategoryCardsProps) {
  return (
    <section className="py-14 bg-gradient-to-b from-white to-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-bold text-stone-800 mb-3">Shop by Category</h2>
          <p className="text-stone-500 max-w-md mx-auto">Find exactly what you need for every stage of your little one's journey</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(selectedCategory === cat.id ? null : cat.id)}
              className={`group relative overflow-hidden rounded-2xl p-6 md:p-8 text-left transition-all duration-300 hover:shadow-xl hover:-translate-y-1 ${
                selectedCategory === cat.id
                  ? 'ring-2 ring-[#FB9B8F] shadow-lg shadow-[#FB9B8F]/15 bg-gradient-to-br ' + cat.color
                  : 'bg-gradient-to-br ' + cat.color + ' hover:shadow-stone-200/50'
              }`}
            >
              {/* Decorative circle */}
              <div className="absolute -right-4 -bottom-4 w-24 h-24 rounded-full bg-white/20 group-hover:scale-125 transition-transform duration-500" />
              <div className="absolute -right-8 -bottom-8 w-20 h-20 rounded-full bg-white/10 group-hover:scale-150 transition-transform duration-700" />

              <div className={`${cat.iconColor} mb-4 transition-transform group-hover:scale-110 duration-300`}>
                {iconMap[cat.icon]}
              </div>
              <h3 className="font-bold text-stone-800 text-sm md:text-base mb-1">{cat.label}</h3>
              <p className="text-xs text-stone-500">{cat.count * 120}+ items</p>

              {selectedCategory === cat.id && (
                <div className="absolute top-3 right-3 w-6 h-6 bg-[#FB9B8F] rounded-full flex items-center justify-center">
                  <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
