import React from 'react';
import { Shield, RefreshCw, Users, Leaf } from 'lucide-react';

export default function TrustBadges() {
  const badges = [
    {
      icon: <Shield className="w-6 h-6" />,
      title: 'Verified Sellers',
      description: 'All sellers are verified moms with community ratings',
      color: 'text-blue-500',
      bg: 'bg-blue-50',
    },
    {
      icon: <RefreshCw className="w-6 h-6" />,
      title: 'Quality Guaranteed',
      description: 'Every item is honestly described with condition ratings',
      color: 'text-emerald-500',
      bg: 'bg-emerald-50',
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: 'Community First',
      description: 'Built by moms, for moms. Local meetups and support',
      color: 'text-violet-500',
      bg: 'bg-violet-50',
    },
    {
      icon: <Leaf className="w-6 h-6" />,
      title: 'Eco-Friendly',
      description: 'Reduce waste by giving baby items a second life',
      color: 'text-[#7BAE7F]',
      bg: 'bg-emerald-50',
    },
  ];

  return (
    <section className="py-12 bg-white border-y border-stone-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {badges.map((badge, i) => (
            <div key={i} className="flex items-start gap-4 group">
              <div className={`w-12 h-12 ${badge.bg} rounded-xl flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform`}>
                <div className={badge.color}>{badge.icon}</div>
              </div>
              <div>
                <h3 className="font-semibold text-stone-800 text-sm mb-1">{badge.title}</h3>
                <p className="text-xs text-stone-500 leading-relaxed">{badge.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
