import React from 'react';
import { Star, Quote } from 'lucide-react';

const testimonials = [
  {
    name: 'Sarah M.',
    avatar: 'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912872873_28de5a46.png',
    role: 'Mom of 2',
    text: "TinyTrade has been a lifesaver! I've saved over $500 buying gently used clothes and toys. The quality is amazing and the community is so supportive.",
    rating: 5,
  },
  {
    name: 'Emily R.',
    avatar: 'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912872230_881f0422.jpg',
    role: 'First-time Mom',
    text: "As a new mom, I was overwhelmed by how much baby stuff costs. TinyTrade helped me get everything I needed at a fraction of the price. Love this community!",
    rating: 5,
  },
  {
    name: 'Jessica L.',
    avatar: 'https://d64gsuwffb70l.cloudfront.net/698dfb7b03602eb8b7e5ccdb_1770912896960_a0d22470.png',
    role: 'Mom of 3',
    text: "I love that my kids' outgrown items find new loving homes. It's sustainable, affordable, and the messaging feature makes transactions so smooth.",
    rating: 5,
  },
];

export default function Testimonials() {
  return (
    <section className="py-16 bg-gradient-to-b from-stone-50 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 bg-amber-100 text-amber-700 text-sm font-semibold rounded-full mb-3">
            Loved by Moms
          </span>
          <h2 className="text-3xl font-bold text-stone-800 mb-3">What Moms Are Saying</h2>
          <p className="text-stone-500 max-w-md mx-auto">
            Join thousands of happy families who trust TinyTrade
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <div
              key={i}
              className="bg-white rounded-2xl p-6 border border-stone-100 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1"
            >
              <Quote className="w-8 h-8 text-[#7BAE7F]/20 mb-4" />
              <p className="text-stone-600 text-sm leading-relaxed mb-6">"{t.text}"</p>
              <div className="flex items-center gap-3">
                <img
                  src={t.avatar}
                  alt={t.name}
                  className="w-11 h-11 rounded-full object-cover ring-2 ring-stone-100"
                />
                <div>
                  <p className="font-semibold text-stone-800 text-sm">{t.name}</p>
                  <p className="text-xs text-stone-500">{t.role}</p>
                </div>
                <div className="ml-auto flex gap-0.5">
                  {Array.from({ length: t.rating }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 text-amber-400 fill-amber-400" />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
