import React, { useState } from 'react';
import { Mail, ArrowRight, Check } from 'lucide-react';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your email');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email)) {
      setError('Please enter a valid email');
      return;
    }
    setSubscribed(true);
    setEmail('');
  };

  return (
    <section className="py-16 bg-gradient-to-br from-[#7BAE7F] to-[#4a7a4e] relative overflow-hidden">
      {/* Decorative elements */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full translate-x-1/3 translate-y-1/3" />
      <div className="absolute top-1/2 left-1/4 w-32 h-32 bg-white/5 rounded-full" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto text-center">
          <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <Mail className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-3xl font-bold text-white mb-3">Stay in the Loop</h2>
          <p className="text-white/70 mb-8 max-w-md mx-auto">
            Get notified about new listings in your area, exclusive deals, and parenting tips from our community.
          </p>

          {subscribed ? (
            <div className="flex items-center justify-center gap-3 bg-white/15 backdrop-blur-md rounded-2xl p-6 max-w-md mx-auto">
              <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center flex-shrink-0">
                <Check className="w-5 h-5 text-[#5a9060]" />
              </div>
              <div className="text-left">
                <p className="font-semibold text-white">You're subscribed!</p>
                <p className="text-sm text-white/70">Check your inbox for a welcome email</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="max-w-md mx-auto">
              <div className="flex bg-white rounded-xl shadow-xl shadow-black/10 overflow-hidden">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  placeholder="Enter your email"
                  className="flex-1 px-5 py-4 text-sm text-stone-700 placeholder:text-stone-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-6 bg-stone-800 text-white font-semibold hover:bg-stone-900 transition-colors flex items-center gap-2"
                >
                  <span className="hidden sm:inline">Subscribe</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {error && (
                <p className="text-sm text-amber-200 mt-2">{error}</p>
              )}
              <p className="text-xs text-white/50 mt-3">
                No spam, unsubscribe anytime. We respect your privacy.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
