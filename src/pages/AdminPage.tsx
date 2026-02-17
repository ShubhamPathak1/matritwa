import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbProfile,
  DbProduct,
  adminFetchStats,
  adminFetchAllUsers,
  adminFetchAllProducts,
  adminDeleteProduct,
  adminDeleteUser,
  adminUpdateUserRole,
  verifyAdmin,
} from '@/lib/database';
import {
  ArrowLeft,
  Users,
  Package,
  ShoppingCart,
  MessageCircle,
  Tag,
  TrendingUp,
  Search,
  Trash2,
  ShieldCheck,
  ShieldOff,
  Loader2,
  ShieldAlert,
  Eye,
  X,
  ChevronDown,
  ChevronUp,
  Calendar,
  MapPin,
  Mail,
  Star,
  AlertTriangle,
} from 'lucide-react';

/* ────────────────────── types ─────────────────────── */
interface DashboardStats {
  totalUsers: number;
  totalProducts: number;
  activeListings: number;
  soldProducts: number;
  totalOffers: number;
  totalConversations: number;
}

type Tab = 'dashboard' | 'users' | 'products';

/* ────────────────────── component ─────────────────── */
export default function AdminPage() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const navigate = useNavigate();

  /* Server-side admin verification */
  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(true);

  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<DbProfile[]>([]);
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [productFilter, setProductFilter] = useState<'all' | 'active' | 'sold'>('all');
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  /* Confirm dialogs */
  const [confirmAction, setConfirmAction] = useState<{
    type: 'delete-user' | 'delete-product' | 'toggle-role';
    id: string;
    name: string;
    extra?: string;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  /* ── Verify admin on mount (server-side check, not just client role) ── */
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/', { replace: true });
      return;
    }

    verifyAdmin(user.id).then((ok) => {
      if (!ok) {
        navigate('/', { replace: true });
      } else {
        setVerified(true);
      }
      setVerifying(false);
    });
  }, [user, authLoading, navigate]);

  /* ── Load data when tab changes ── */
  useEffect(() => {
    if (!verified) return;

    const load = async () => {
      setLoadingData(true);
      try {
        if (activeTab === 'dashboard') {
          const s = await adminFetchStats();
          setStats(s);
        } else if (activeTab === 'users') {
          const u = await adminFetchAllUsers();
          setUsers(u);
        } else if (activeTab === 'products') {
          const p = await adminFetchAllProducts();
          setProducts(p);
        }
      } catch (err) {
        console.error('Admin data load error:', err);
      } finally {
        setLoadingData(false);
      }
    };

    load();
  }, [activeTab, verified]);

  /* ── Filtered lists ── */
  const filteredUsers = useMemo(() => {
    if (!userSearch.trim()) return users;
    const q = userSearch.toLowerCase();
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [users, userSearch]);

  const filteredProducts = useMemo(() => {
    let list = products;
    if (productFilter === 'active') list = list.filter((p) => !p.is_sold);
    if (productFilter === 'sold') list = list.filter((p) => p.is_sold);
    if (productSearch.trim()) {
      const q = productSearch.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.seller as any)?.name?.toLowerCase()?.includes(q)
      );
    }
    return list;
  }, [products, productSearch, productFilter]);

  /* ── Actions ── */
  const handleConfirm = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      if (confirmAction.type === 'delete-user') {
        await adminDeleteUser(confirmAction.id);
        setUsers((prev) => prev.filter((u) => u.id !== confirmAction.id));
      } else if (confirmAction.type === 'delete-product') {
        await adminDeleteProduct(confirmAction.id);
        setProducts((prev) => prev.filter((p) => p.id !== confirmAction.id));
      } else if (confirmAction.type === 'toggle-role') {
        const newRole = confirmAction.extra === 'admin' ? 'user' : 'admin';
        await adminUpdateUserRole(confirmAction.id, newRole);
        setUsers((prev) =>
          prev.map((u) => (u.id === confirmAction.id ? { ...u, role: newRole } : u))
        );
      }
    } catch (err) {
      console.error('Admin action failed:', err);
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  /* ── Guard: show spinner while verifying ── */
  if (authLoading || verifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <Loader2 className="w-8 h-8 animate-spin text-[#FB9B8F]" />
      </div>
    );
  }

  if (!verified || !isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 gap-4">
        <ShieldAlert className="w-16 h-16 text-red-400" />
        <h1 className="text-xl font-bold text-stone-800">Access Denied</h1>
        <p className="text-stone-500">You do not have permission to view this page.</p>
        <button
          onClick={() => navigate('/')}
          className="px-5 py-2 bg-[#FB9B8F] text-white rounded-full text-sm font-semibold hover:shadow-lg transition-all"
        >
          Go Home
        </button>
      </div>
    );
  }

  /* ────────────────────── RENDER ─────────────────────── */
  return (
    <div className="min-h-screen bg-stone-50">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="p-2 rounded-xl hover:bg-stone-100 transition-colors"
            >
              <ArrowLeft className="w-5 h-5 text-stone-600" />
            </button>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-[#F57799]" />
              <h1 className="text-lg font-bold bg-gradient-to-r from-[#F57799] to-[#FB9B8F] bg-clip-text text-transparent">
                Admin Panel
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <img
              src={user!.avatar_url}
              alt={user!.name}
              className="w-7 h-7 rounded-full object-cover"
            />
            <span className="text-sm font-medium text-stone-700 hidden sm:block">{user!.name}</span>
            <span className="text-[10px] font-bold text-white bg-[#F57799] px-2 py-0.5 rounded-full uppercase">
              Admin
            </span>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Tabs */}
        <div className="flex items-center gap-1 bg-stone-100 rounded-2xl p-1 mb-6 w-fit">
          {(
            [
              { key: 'dashboard', label: 'Dashboard', icon: TrendingUp },
              { key: 'users', label: 'Users', icon: Users },
              { key: 'products', label: 'Products', icon: Package },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                activeTab === key
                  ? 'bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white shadow-sm'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {loadingData ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-7 h-7 animate-spin text-[#FB9B8F]" />
          </div>
        ) : (
          <>
            {/* ──────────── Dashboard Tab ──────────── */}
            {activeTab === 'dashboard' && stats && (
              <div className="space-y-6">
                <h2 className="text-lg font-bold text-stone-800">Overview</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  {[
                    { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'from-blue-500 to-blue-600' },
                    { label: 'Total Products', value: stats.totalProducts, icon: Package, color: 'from-purple-500 to-purple-600' },
                    { label: 'Active Listings', value: stats.activeListings, icon: Tag, color: 'from-emerald-500 to-emerald-600' },
                    { label: 'Sold Items', value: stats.soldProducts, icon: ShoppingCart, color: 'from-amber-500 to-amber-600' },
                    { label: 'Total Offers', value: stats.totalOffers, icon: TrendingUp, color: 'from-rose-500 to-rose-600' },
                    { label: 'Conversations', value: stats.totalConversations, icon: MessageCircle, color: 'from-cyan-500 to-cyan-600' },
                  ].map(({ label, value, icon: Icon, color }) => (
                    <div
                      key={label}
                      className="bg-white rounded-2xl border border-stone-200 p-5 hover:shadow-md transition-shadow"
                    >
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-3`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <p className="text-2xl font-bold text-stone-800">{value}</p>
                      <p className="text-xs text-stone-500 mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>

                {/* Quick actions */}
                <div className="bg-white rounded-2xl border border-stone-200 p-6">
                  <h3 className="text-sm font-bold text-stone-700 mb-3">Quick Actions</h3>
                  <div className="flex flex-wrap gap-3">
                    <button
                      onClick={() => setActiveTab('users')}
                      className="px-4 py-2 bg-stone-100 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-200 transition-colors"
                    >
                      Manage Users →
                    </button>
                    <button
                      onClick={() => setActiveTab('products')}
                      className="px-4 py-2 bg-stone-100 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-200 transition-colors"
                    >
                      Manage Products →
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ──────────── Users Tab ──────────── */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-stone-800">
                    Users <span className="text-sm font-normal text-stone-400">({filteredUsers.length})</span>
                  </h2>
                  <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input
                      type="text"
                      placeholder="Search name, email, or role…"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                    />
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                  {/* Table header */}
                  <div className="hidden md:grid grid-cols-[2fr_2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 bg-stone-50 border-b border-stone-200 text-xs font-semibold text-stone-500 uppercase">
                    <span>Name</span>
                    <span>Email</span>
                    <span>Role</span>
                    <span>Location</span>
                    <span>Joined</span>
                    <span className="text-right">Actions</span>
                  </div>

                  {filteredUsers.length === 0 ? (
                    <div className="px-5 py-12 text-center text-stone-400 text-sm">No users found.</div>
                  ) : (
                    filteredUsers.map((u) => (
                      <div key={u.id} className="border-b border-stone-100 last:border-0">
                        {/* Desktop row */}
                        <div className="hidden md:grid grid-cols-[2fr_2fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3.5 items-center hover:bg-stone-50/60 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <img
                              src={u.avatar_url}
                              alt={u.name}
                              className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                            />
                            <span className="text-sm font-medium text-stone-800 truncate">{u.name}</span>
                          </div>
                          <span className="text-sm text-stone-600 truncate">{u.email}</span>
                          <span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                u.role === 'admin'
                                  ? 'bg-[#F57799]/10 text-[#F57799]'
                                  : 'bg-stone-100 text-stone-500'
                              }`}
                            >
                              {u.role}
                            </span>
                          </span>
                          <span className="text-sm text-stone-500 truncate">{u.location || '—'}</span>
                          <span className="text-xs text-stone-400">
                            {new Date(u.created_at).toLocaleDateString()}
                          </span>
                          <div className="flex items-center gap-1 justify-end">
                            <button
                              onClick={() =>
                                setConfirmAction({
                                  type: 'toggle-role',
                                  id: u.id,
                                  name: u.name,
                                  extra: u.role,
                                })
                              }
                              className="p-2 rounded-lg hover:bg-stone-100 transition-colors"
                              title={u.role === 'admin' ? 'Demote to user' : 'Promote to admin'}
                            >
                              {u.role === 'admin' ? (
                                <ShieldOff className="w-4 h-4 text-amber-500" />
                              ) : (
                                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                              )}
                            </button>
                            <button
                              onClick={() =>
                                setConfirmAction({
                                  type: 'delete-user',
                                  id: u.id,
                                  name: u.name,
                                })
                              }
                              className="p-2 rounded-lg hover:bg-red-50 transition-colors"
                              title="Delete user"
                            >
                              <Trash2 className="w-4 h-4 text-red-400" />
                            </button>
                          </div>
                        </div>

                        {/* Mobile card */}
                        <div className="md:hidden px-4 py-3">
                          <button
                            onClick={() =>
                              setExpandedUser(expandedUser === u.id ? null : u.id)
                            }
                            className="flex items-center justify-between w-full"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={u.avatar_url}
                                alt={u.name}
                                className="w-9 h-9 rounded-full object-cover"
                              />
                              <div className="text-left min-w-0">
                                <p className="text-sm font-medium text-stone-800 truncate">{u.name}</p>
                                <p className="text-xs text-stone-500 truncate">{u.email}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                  u.role === 'admin'
                                    ? 'bg-[#F57799]/10 text-[#F57799]'
                                    : 'bg-stone-100 text-stone-500'
                                }`}
                              >
                                {u.role}
                              </span>
                              {expandedUser === u.id ? (
                                <ChevronUp className="w-4 h-4 text-stone-400" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-stone-400" />
                              )}
                            </div>
                          </button>
                          {expandedUser === u.id && (
                            <div className="mt-3 pl-12 space-y-2 text-sm text-stone-600">
                              <div className="flex items-center gap-2">
                                <MapPin className="w-3.5 h-3.5" />
                                <span>{u.location || 'Not set'}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Calendar className="w-3.5 h-3.5" />
                                <span>Joined {new Date(u.created_at).toLocaleDateString()}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Star className="w-3.5 h-3.5" />
                                <span>Rating: {u.rating} ({u.reviews_count} reviews)</span>
                              </div>
                              <div className="flex gap-2 pt-2">
                                <button
                                  onClick={() =>
                                    setConfirmAction({
                                      type: 'toggle-role',
                                      id: u.id,
                                      name: u.name,
                                      extra: u.role,
                                    })
                                  }
                                  className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 rounded-lg text-xs font-medium hover:bg-stone-200 transition-colors"
                                >
                                  {u.role === 'admin' ? (
                                    <><ShieldOff className="w-3.5 h-3.5 text-amber-500" /> Demote</>
                                  ) : (
                                    <><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Promote</>
                                  )}
                                </button>
                                <button
                                  onClick={() =>
                                    setConfirmAction({
                                      type: 'delete-user',
                                      id: u.id,
                                      name: u.name,
                                    })
                                  }
                                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 rounded-lg text-xs font-medium text-red-600 hover:bg-red-100 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" /> Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ──────────── Products Tab ──────────── */}
            {activeTab === 'products' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-stone-800">
                    Products <span className="text-sm font-normal text-stone-400">({filteredProducts.length})</span>
                  </h2>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                    <div className="flex items-center bg-stone-100 rounded-xl p-0.5">
                      {(['all', 'active', 'sold'] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => setProductFilter(f)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${
                            productFilter === f
                              ? 'bg-white text-stone-800 shadow-sm'
                              : 'text-stone-500'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input
                        type="text"
                        placeholder="Search products…"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProducts.length === 0 ? (
                    <div className="col-span-full text-center py-12 text-stone-400 text-sm">
                      No products found.
                    </div>
                  ) : (
                    filteredProducts.map((p) => (
                      <div
                        key={p.id}
                        className="bg-white rounded-2xl border border-stone-200 overflow-hidden hover:shadow-md transition-shadow"
                      >
                        <div className="relative">
                          {p.image_url ? (
                            <img
                              src={p.image_url}
                              alt={p.title}
                              className="w-full h-40 object-cover"
                            />
                          ) : (
                            <div className="w-full h-40 bg-stone-100 flex items-center justify-center">
                              <Package className="w-10 h-10 text-stone-300" />
                            </div>
                          )}
                          {p.is_sold && (
                            <div className="absolute top-2 right-2 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                              SOLD
                            </div>
                          )}
                          <div className="absolute top-2 left-2 bg-white/90 backdrop-blur text-[10px] font-bold px-2 py-0.5 rounded-full text-stone-600">
                            {p.category}
                          </div>
                        </div>
                        <div className="p-4">
                          <h3 className="text-sm font-semibold text-stone-800 line-clamp-1">{p.title}</h3>
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-base font-bold text-[#F57799]">
                              Rs {p.price.toLocaleString()}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                                p.condition === 'New'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : p.condition === 'Like New'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              {p.condition}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-3 text-xs text-stone-500">
                            <img
                              src={(p.seller as any)?.avatar_url || ''}
                              alt="seller"
                              className="w-5 h-5 rounded-full object-cover"
                            />
                            <span className="truncate">{(p.seller as any)?.name || 'Unknown'}</span>
                            <span className="ml-auto">{new Date(p.created_at).toLocaleDateString()}</span>
                          </div>
                          <div className="flex gap-2 mt-3">
                            <button
                              onClick={() =>
                                setConfirmAction({
                                  type: 'delete-product',
                                  id: p.id,
                                  name: p.title,
                                })
                              }
                              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 rounded-lg text-xs font-medium text-red-600 hover:bg-red-100 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ──────────── Confirm Modal ──────────── */}
      {confirmAction && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-500" />
              </div>
              <h3 className="text-base font-bold text-stone-800">Confirm Action</h3>
            </div>

            <p className="text-sm text-stone-600">
              {confirmAction.type === 'delete-user' && (
                <>
                  Are you sure you want to <strong>delete</strong> user{' '}
                  <strong>{confirmAction.name}</strong>? This will remove all their data permanently.
                </>
              )}
              {confirmAction.type === 'delete-product' && (
                <>
                  Are you sure you want to <strong>delete</strong> product{' '}
                  <strong>{confirmAction.name}</strong>? This cannot be undone.
                </>
              )}
              {confirmAction.type === 'toggle-role' && (
                <>
                  {confirmAction.extra === 'admin'
                    ? `Demote ${confirmAction.name} from admin to regular user?`
                    : `Promote ${confirmAction.name} to admin? They will have full admin access.`}
                </>
              )}
            </p>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setConfirmAction(null)}
                disabled={actionLoading}
                className="flex-1 px-4 py-2.5 bg-stone-100 text-stone-700 rounded-xl text-sm font-semibold hover:bg-stone-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={actionLoading}
                className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 ${
                  confirmAction.type === 'toggle-role' && confirmAction.extra !== 'admin'
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : 'bg-red-500 hover:bg-red-600'
                }`}
              >
                {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {confirmAction.type === 'delete-user' && 'Delete User'}
                {confirmAction.type === 'delete-product' && 'Delete Product'}
                {confirmAction.type === 'toggle-role' &&
                  (confirmAction.extra === 'admin' ? 'Demote' : 'Promote')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
