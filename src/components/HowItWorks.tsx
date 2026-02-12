import React from 'react';
import { Camera, Tag, MessageCircle, Heart } from 'lucide-react';

export default function HowItWorks() {
  const steps = [
    {
      icon: <Camera className="w-7 h-7" />,
      title: 'Snap & List',
      description: 'Take photos of items your little one has outgrown and create a listing in seconds.',
      color: 'from-pink-500 to-rose-500',
      bg: 'bg-pink-50',
    },
    {
      icon: <Tag className="w-7 h-7" />,
      title: 'Set Your Price',
      description: 'Choose a fair price or let buyers make offers. We suggest prices based on similar items.',
      color: 'from-amber-500 to-orange-500',
      bg: 'bg-amber-50',
    },
    {
      icon: <MessageCircle className="w-7 h-7" />,
      title: 'Connect & Chat',
      description: 'Message buyers directly, answer questions, and arrange safe meetups or shipping.',
      color: 'from-[#7BAE7F] to-[#5a9060]',
      bg: 'bg-emerald-50',
    },
    {
      icon: <Heart className="w-7 h-7" />,
      title: 'Pass It Forward',
      description: 'Complete the sale and give baby items a loving new home. Everyone wins!',
      color: 'from-violet-500 to-purple-500',
      bg: 'bg-violet-50',
    },
  ];

  return (
    <section className="py-16 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <span className="inline-block px-4 py-1.5 bg-[#7BAE7F]/10 text-[#5a9060] text-sm font-semibold rounded-full mb-3">
            Simple & Safe
          </span>
          <h2 className="text-3xl font-bold text-stone-800 mb-3">How TinyTrade Works</h2>
          <p className="text-stone-500 max-w-md mx-auto">
            Buy and sell baby items in just a few simple steps. It's easy, safe, and sustainable.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, i) => (
            <div key={i} className="relative group">
              {/* Connector line */}
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-12 left-[calc(50%+2rem)] w-[calc(100%-4rem)] h-0.5 bg-stone-200">
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 bg-stone-300 rounded-full" />
                </div>
              )}

              <div className="text-center p-6">
                <div className={`w-16 h-16 ${step.bg} rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <div className={`bg-gradient-to-br ${step.color} bg-clip-text text-transparent`}>
                    {React.cloneElement(step.icon, { className: 'w-7 h-7', stroke: 'url(#grad)' })}
                  </div>
                  <div className={`absolute w-16 h-16 rounded-2xl bg-gradient-to-br ${step.color} opacity-0 group-hover:opacity-10 transition-opacity`} />
                </div>
                <div className="w-8 h-8 bg-stone-100 rounded-full flex items-center justify-center mx-auto mb-3 text-sm font-bold text-stone-500">
                  {i + 1}
                </div>
                <h3 className="text-lg font-bold text-stone-800 mb-2">{step.title}</h3>
                <p className="text-sm text-stone-500 leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
