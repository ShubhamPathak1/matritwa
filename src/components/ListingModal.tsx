import React, { useState } from 'react';
import { X, Camera, Plus, ChevronRight, ChevronLeft, Check, Loader2 } from 'lucide-react';
import { sellerReceives, sellerFee, buyerTotal, formatRs, COMMISSION_RATE } from '@/lib/pricing';
import { useAuth } from '@/contexts/AuthContext';
import { createProduct } from '@/lib/database';
import { defaultProductImages } from '@/data/products';

interface ListingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNeedAuth: () => void;
  onProductCreated: () => void;
}

export default function ListingModal({ isOpen, onClose, onNeedAuth, onProductCreated }: ListingModalProps) {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    condition: '',
    price: '',
    originalPrice: '',
    size: '',
    ageRange: '',
    location: '',
    photos: [] as string[],
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateForm = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handlePhotoUpload = () => {
    if (form.photos.length < 6) {
      setForm((prev) => ({
        ...prev,
        photos: [...prev.photos, defaultProductImages[prev.photos.length % defaultProductImages.length]],
      }));
    }
  };

  const resetForm = () => {
    setStep(1);
    setForm({ title: '', description: '', category: '', condition: '', price: '', originalPrice: '', size: '', ageRange: '', location: '', photos: [] });
    setError('');
    setSubmitted(false);
  };

  const handleSubmit = async () => {
    if (!user) { onNeedAuth(); return; }
    setError('');
    setSubmitting(true);

    try {
      const productData = {
        title: form.title,
        price: parseFloat(form.price) || 0,
        original_price: parseFloat(form.originalPrice) || parseFloat(form.price) * 1.5,
        category: form.category,
        condition: form.condition,
        size: form.size,
        age_range: form.ageRange,
        image_url: form.photos[0] || defaultProductImages[0],
        seller_id: user.id,
        description: form.description,
        location: form.location || user.location || 'United States',
      };
      console.log('Creating product:', productData);
      const result = await createProduct(productData);
      console.log('Product created:', result);

      setSubmitted(true);
      onProductCreated();
      setTimeout(() => {
        resetForm();
        onClose();
      }, 2500);
    } catch (err: any) {
      setError(err.message || 'Failed to create listing');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  if (!user) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
        <div className="relative bg-white rounded-3xl max-w-sm w-full p-8 text-center shadow-2xl" onClick={(e) => e.stopPropagation()}>
          <div className="w-16 h-16 bg-[#7BAE7F]/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <Plus className="w-7 h-7 text-[#7BAE7F]" />
          </div>
          <h3 className="text-lg font-bold text-stone-800 mb-2">Sign in to sell</h3>
          <p className="text-sm text-stone-500 mb-6">Create an account or sign in to list your items.</p>
          <button
            onClick={() => { onClose(); onNeedAuth(); }}
            className="w-full py-3 bg-gradient-to-r from-[#7BAE7F] to-[#5a9060] text-white font-semibold rounded-xl hover:shadow-lg transition-all"
          >
            Sign In / Sign Up
          </button>
        </div>
      </div>
    );
  }

  const categories = [
    { id: 'clothes', label: 'Baby Clothes' },
    { id: 'toys', label: 'Toys & Books' },
    { id: 'gear', label: 'Gear & Equipment' },
    { id: 'maternity', label: 'Maternity & Nursing' },
  ];

  const conditions = [
    { id: 'Like New', label: 'Like New', desc: 'Barely used, no visible wear' },
    { id: 'Gently Used', label: 'Gently Used', desc: 'Light wear, great condition' },
    { id: 'Well-Loved', label: 'Well-Loved', desc: 'Visible wear but still functional' },
  ];

  const conditionColors: Record<string, string> = {
    'Like New': 'border-emerald-300 bg-emerald-50 text-emerald-700',
    'Gently Used': 'border-amber-300 bg-amber-50 text-amber-700',
    'Well-Loved': 'border-rose-300 bg-rose-50 text-rose-700',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative bg-white rounded-3xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-stone-100">
          <div>
            <h3 className="text-lg font-bold text-stone-800">{submitted ? 'Listed!' : 'Sell an Item'}</h3>
            {!submitted && <p className="text-sm text-stone-500">Step {step} of 3</p>}
          </div>
          <button onClick={() => { resetForm(); onClose(); }} className="p-2 hover:bg-stone-100 rounded-xl transition-colors">
            <X className="w-5 h-5 text-stone-500" />
          </button>
        </div>

        {/* Progress */}
        {!submitted && (
          <div className="px-5 pt-4">
            <div className="flex gap-2">
              {[1, 2, 3].map((s) => (
                <div key={s} className={`flex-1 h-1.5 rounded-full transition-all ${s <= step ? 'bg-[#7BAE7F]' : 'bg-stone-200'}`} />
              ))}
            </div>
          </div>
        )}

        <div className="p-5">
          {submitted ? (
            <div className="text-center py-10">
              <div className="w-16 h-16 bg-[#7BAE7F] rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                <Check className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-stone-800 mb-2">Your item is live!</h3>
              <p className="text-stone-500">Buyers can now see your listing. You'll be notified when someone is interested.</p>
            </div>
          ) : step === 1 ? (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-3">Photos</label>
                <div className="grid grid-cols-3 gap-3">
                  {form.photos.map((photo, i) => (
                    <div key={i} className="aspect-square rounded-xl overflow-hidden bg-stone-100 relative group">
                      <img src={photo} alt="" className="w-full h-full object-cover" />
                      <button
                        onClick={() => setForm((prev) => ({ ...prev, photos: prev.photos.filter((_, idx) => idx !== i) }))}
                        className="absolute top-1 right-1 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  {form.photos.length < 6 && (
                    <button onClick={handlePhotoUpload} className="aspect-square rounded-xl border-2 border-dashed border-stone-300 hover:border-[#7BAE7F] flex flex-col items-center justify-center gap-1 transition-colors">
                      <Camera className="w-6 h-6 text-stone-400" />
                      <span className="text-xs text-stone-500">Add Photo</span>
                    </button>
                  )}
                </div>
                <p className="text-xs text-stone-400 mt-2">Add up to 6 photos. First photo will be the cover.</p>
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">Title</label>
                <input type="text" value={form.title} onChange={(e) => updateForm('title', e.target.value)} placeholder="e.g., Floral Cotton Onesie Set" className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40 focus:border-[#7BAE7F]" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">Description</label>
                <textarea value={form.description} onChange={(e) => updateForm('description', e.target.value)} placeholder="Describe your item, including any wear or defects..." rows={3} className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40 focus:border-[#7BAE7F] resize-none" />
              </div>
            </div>
          ) : step === 2 ? (
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-3">Category</label>
                <div className="grid grid-cols-2 gap-3">
                  {categories.map((cat) => (
                    <button key={cat.id} onClick={() => updateForm('category', cat.id)} className={`p-4 rounded-xl border-2 text-left transition-all ${form.category === cat.id ? 'border-[#7BAE7F] bg-[#7BAE7F]/5' : 'border-stone-200 hover:border-stone-300'}`}>
                      <p className="text-sm font-medium text-stone-700">{cat.label}</p>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-3">Condition</label>
                <div className="space-y-2">
                  {conditions.map((c) => (
                    <button key={c.id} onClick={() => updateForm('condition', c.id)} className={`w-full p-4 rounded-xl border-2 text-left transition-all ${form.condition === c.id ? conditionColors[c.id] : 'border-stone-200 hover:border-stone-300'}`}>
                      <p className="text-sm font-semibold">{c.label}</p>
                      <p className="text-xs text-stone-500 mt-0.5">{c.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-2">Your Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-sm font-medium">Rs</span>
                    <input type="number" value={form.price} onChange={(e) => updateForm('price', e.target.value)} placeholder="0" className="w-full pl-10 pr-4 py-3 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40 focus:border-[#7BAE7F]" />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-2">Original Price</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 text-sm font-medium">Rs</span>
                    <input type="number" value={form.originalPrice} onChange={(e) => updateForm('originalPrice', e.target.value)} placeholder="0" className="w-full pl-10 pr-4 py-3 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40 focus:border-[#7BAE7F]" />
                  </div>
                </div>
              </div>

              {/* Commission breakdown */}
              {form.price && parseFloat(form.price) > 0 && (
                <div className="bg-stone-50 rounded-xl p-4 border border-stone-100 space-y-2">
                  <p className="text-xs font-semibold text-stone-500 uppercase tracking-wide">Earnings Preview</p>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-stone-600">Listed price</span>
                    <span className="font-medium text-stone-700">{formatRs(parseFloat(form.price))}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-stone-600">Platform fee ({COMMISSION_RATE * 100}%)</span>
                    <span className="font-medium text-red-500">− {formatRs(sellerFee(parseFloat(form.price)))}</span>
                  </div>
                  <div className="border-t border-stone-200 pt-2 flex items-center justify-between text-sm">
                    <span className="font-semibold text-stone-700">You'll receive</span>
                    <span className="font-bold text-[#5a9060]">{formatRs(sellerReceives(parseFloat(form.price)))}</span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1">Buyer pays {formatRs(buyerTotal(parseFloat(form.price)))} (incl. delivery & service fee)</p>
                </div>
              )}
              {(form.category === 'clothes' || form.category === 'gear') && (
                <div>
                  <label className="block text-sm font-semibold text-stone-700 mb-2">Size</label>
                  <select value={form.size} onChange={(e) => updateForm('size', e.target.value)} className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40 appearance-none bg-white">
                    <option value="">Select size</option>
                    <option value="Newborn">Newborn</option>
                    <option value="0-3 mo">0-3 months</option>
                    <option value="3-6 mo">3-6 months</option>
                    <option value="6-9 mo">6-9 months</option>
                    <option value="9-12 mo">9-12 months</option>
                    <option value="12-18 mo">12-18 months</option>
                    <option value="18-24 mo">18-24 months</option>
                    <option value="2T">2T</option>
                    <option value="3T">3T</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">Age Range</label>
                <select value={form.ageRange} onChange={(e) => updateForm('ageRange', e.target.value)} className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40 appearance-none bg-white">
                  <option value="">Select age range</option>
                  <option value="0-3 months">0-3 months</option>
                  <option value="3-6 months">3-6 months</option>
                  <option value="6-12 months">6-12 months</option>
                  <option value="12-18 months">12-18 months</option>
                  <option value="18-24 months">18-24 months</option>
                  <option value="2+ years">2+ years</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-semibold text-stone-700 mb-2">Location</label>
                <input type="text" value={form.location} onChange={(e) => updateForm('location', e.target.value)} placeholder="e.g., Brooklyn, NY" className="w-full px-4 py-3 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#7BAE7F]/40 focus:border-[#7BAE7F]" />
              </div>
              {error && <p className="text-sm text-red-500 bg-red-50 p-3 rounded-xl">{error}</p>}
            </div>
          )}

          {/* Error display (always visible) */}
          {error && step !== 3 && <p className="text-sm text-red-500 bg-red-50 p-3 rounded-xl mt-3">{error}</p>}
        </div>

        {/* Footer */}
        {!submitted && (
          <div className="flex items-center justify-between p-5 border-t border-stone-100">
            {step > 1 ? (
              <button onClick={() => setStep(step - 1)} className="flex items-center gap-1 px-4 py-2.5 text-sm font-medium text-stone-600 hover:bg-stone-100 rounded-xl transition-colors">
                <ChevronLeft className="w-4 h-4" />Back
              </button>
            ) : <div />}
            {step < 3 ? (
              <button onClick={() => setStep(step + 1)} className="flex items-center gap-1 px-6 py-2.5 bg-[#7BAE7F] text-white text-sm font-semibold rounded-xl hover:bg-[#6a9d6e] transition-colors">
                Next<ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitting || !form.title || !form.category || !form.condition || !form.price}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-[#7BAE7F] to-[#5a9060] text-white text-sm font-semibold rounded-xl hover:shadow-lg hover:shadow-[#7BAE7F]/25 transition-all disabled:opacity-50"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {submitting ? 'Listing...' : 'List Item'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
