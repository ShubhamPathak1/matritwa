import React, { useState, useMemo } from 'react';
import { X, Mail, Lock, User, Eye, EyeOff, ShoppingBag, Loader2, Check, Phone } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { validatePassword } from '@/lib/database';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { login, loginWithGoogle, register, error: authError, clearError } = useAuth();
  const [tab, setTab] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  // Password strength rules (live feedback)
  const passwordChecks = useMemo(() => {
    const p = form.password;
    return [
      { label: 'At least 8 characters', met: p.length >= 8 },
      { label: 'Uppercase letter', met: /[A-Z]/.test(p) },
      { label: 'Lowercase letter', met: /[a-z]/.test(p) },
      { label: 'Number', met: /[0-9]/.test(p) },
      { label: 'Special character (!@#$...)', met: /[^A-Za-z0-9]/.test(p) },
    ];
  }, [form.password]);

  const passwordStrength = useMemo(() => {
    const met = passwordChecks.filter((c) => c.met).length;
    if (met <= 1) return { label: 'Weak', color: 'bg-red-500', width: '20%' };
    if (met <= 2) return { label: 'Weak', color: 'bg-red-400', width: '40%' };
    if (met <= 3) return { label: 'Fair', color: 'bg-amber-400', width: '60%' };
    if (met <= 4) return { label: 'Good', color: 'bg-emerald-400', width: '80%' };
    return { label: 'Strong', color: 'bg-emerald-500', width: '100%' };
  }, [passwordChecks]);

  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (tab === 'signup' && !form.name.trim()) newErrors.name = 'Name is required';

    if (!form.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) newErrors.email = 'Enter a valid email address';

    if (!form.password) {
      newErrors.password = 'Password is required';
    } else if (tab === 'signup') {
      const { valid, errors: pwErrors } = validatePassword(form.password);
      if (!valid) newErrors.password = pwErrors[0]; // show first unmet rule
    } else if (form.password.length < 8) {
      newErrors.password = 'At least 8 characters';
    }

    if (tab === 'signup') {
      if (!form.phone.trim()) newErrors.phone = 'Phone number is required';
      if (!form.confirmPassword) newErrors.confirmPassword = 'Please confirm your password';
      else if (form.password !== form.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    if (!validate()) return;

    setLoading(true);
    try {
      if (tab === 'signin') {
        await login(form.email, form.password);
        setSuccessMessage('Welcome back!');
        setSuccess(true);
        setTimeout(() => {
          setSuccess(false);
          setSuccessMessage('');
                  setForm({ name: '', email: '', password: '', confirmPassword: '', phone: '' });
          onClose();
        }, 500);
      } else {
        await register(form.name, form.email, form.password, form.phone);
        setSuccessMessage('Verification email sent! Please check your inbox and click the link to activate your account.');
        setSuccess(true);
        // Don't auto-close — let user read the message and close manually
      }
    } catch {
      // Error is handled by AuthContext
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="bg-gradient-to-br from-[#FB9B8F] to-[#F57799] p-8 text-center relative">
          <button onClick={onClose} className="absolute top-4 right-4 p-2 bg-white/20 hover:bg-white/30 rounded-full transition-colors">
            <X className="w-4 h-4 text-white" />
          </button>
          <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <ShoppingBag className="w-7 h-7 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-white">Welcome to Matritwa</h2>
          <p className="text-white/70 text-sm mt-1">Join our community of moms</p>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-stone-200">
          <button
            onClick={() => { setTab('signin'); setErrors({}); clearError(); }}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${tab === 'signin' ? 'text-[#F57799] border-b-2 border-[#FB9B8F]' : 'text-stone-400 hover:text-stone-600'}`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setTab('signup'); setErrors({}); clearError(); }}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${tab === 'signup' ? 'text-[#F57799] border-b-2 border-[#FB9B8F]' : 'text-stone-400 hover:text-stone-600'}`}
          >
            Sign Up
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {success ? (
            <div className="text-center py-6">
              <div className="w-14 h-14 bg-[#FB9B8F] rounded-full flex items-center justify-center mx-auto mb-3">
                {tab === 'signup' ? (
                  <Mail className="w-7 h-7 text-white" />
                ) : (
                  <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </div>
              <h3 className="text-lg font-bold text-stone-800">{tab === 'signin' ? 'Welcome back!' : 'Check your email'}</h3>
              <p className="text-sm text-stone-500 mt-1 px-4">{successMessage}</p>
              {tab === 'signup' && (
                <button
                  type="button"
                  onClick={() => {
                    setSuccess(false);
                    setSuccessMessage('');
                    setForm({ name: '', email: '', password: '', confirmPassword: '', phone: '' });
                    setTab('signin');
                  }}
                  className="mt-4 text-sm font-medium text-[#F57799] hover:underline"
                >
                  Go to Sign In
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Google OAuth Button */}
              <button
                type="button"
                disabled={googleLoading}
                onClick={async () => {
                  setGoogleLoading(true);
                  clearError();
                  try {
                    await loginWithGoogle();
                  } catch {
                    // error handled in context
                  } finally {
                    setGoogleLoading(false);
                  }
                }}
                className="w-full py-3 border border-stone-200 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-50 transition-colors flex items-center justify-center gap-3 disabled:opacity-60"
              >
                {googleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                )}
                {tab === 'signin' ? 'Sign in with Google' : 'Sign up with Google'}
              </button>

              <div className="flex items-center gap-3">
                <div className="flex-1 h-px bg-stone-200" />
                <span className="text-xs text-stone-400">or</span>
                <div className="flex-1 h-px bg-stone-200" />
              </div>

              {tab === 'signup' && (
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 ${errors.name ? 'border-red-300' : 'border-stone-200'}`} />
                  </div>
                  {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                </div>
              )}

              {tab === 'signup' && (
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="e.g. 98XXXXXXXX" className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 ${errors.phone ? 'border-red-300' : 'border-stone-200'}`} />
                  </div>
                  {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
                  {!errors.phone && <p className="text-xs text-stone-400 mt-1">Required for marketplace transactions</p>}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" className={`w-full pl-10 pr-4 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 ${errors.email ? 'border-red-300' : 'border-stone-200'}`} />
                </div>
                {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                  <input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Min 8 characters" className={`w-full pl-10 pr-12 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 ${errors.password ? 'border-red-300' : 'border-stone-200'}`} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-stone-100 rounded">
                    {showPassword ? <EyeOff className="w-4 h-4 text-stone-400" /> : <Eye className="w-4 h-4 text-stone-400" />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}

                {/* Password strength indicator (signup only) */}
                {tab === 'signup' && form.password.length > 0 && (
                  <div className="mt-2 space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-stone-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-300 ${passwordStrength.color}`} style={{ width: passwordStrength.width }} />
                      </div>
                      <span className={`text-xs font-medium ${passwordStrength.color.replace('bg-', 'text-')}`}>{passwordStrength.label}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {passwordChecks.map((check) => (
                        <div key={check.label} className="flex items-center gap-1.5">
                          <Check className={`w-3 h-3 flex-shrink-0 ${check.met ? 'text-emerald-500' : 'text-stone-300'}`} />
                          <span className={`text-xs ${check.met ? 'text-emerald-600' : 'text-stone-400'}`}>{check.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm password (signup only) */}
              {tab === 'signup' && (
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1.5">Confirm Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input type={showConfirmPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} placeholder="Re-enter your password" className={`w-full pl-10 pr-12 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40 ${errors.confirmPassword ? 'border-red-300' : 'border-stone-200'}`} />
                    <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 hover:bg-stone-100 rounded">
                      {showConfirmPassword ? <EyeOff className="w-4 h-4 text-stone-400" /> : <Eye className="w-4 h-4 text-stone-400" />}
                    </button>
                  </div>
                  {errors.confirmPassword && <p className="text-xs text-red-500 mt-1">{errors.confirmPassword}</p>}
                </div>
              )}

              {authError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
                  <p className="text-sm text-red-600">{authError}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white font-semibold rounded-xl hover:shadow-lg hover:shadow-[#FB9B8F]/25 transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {tab === 'signin' ? 'Sign In' : 'Create Account'}
              </button>

              {tab === 'signup' && (
                <p className="text-xs text-stone-400 text-center">
                  You&apos;ll receive a verification email to confirm your account.
                </p>
              )}
            </>
          )}
        </form>
      </div>
    </div>
  );
}
