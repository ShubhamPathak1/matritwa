import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  DbProfile,
  DbProduct,
  DbOfferWithDetails,
  adminFetchStats,
  adminFetchAllUsers,
  adminFetchAllProducts,
  adminFetchAllOffers,
  adminDeleteProduct,
  adminDeleteUser,
  adminUpdateUserRole,
  adminFetchProductTimeline,
  adminFetchUserTimeline,
  adminFetchOfferTimeline,
  adminFetchCategoryDistribution,
  adminFetchRecentActivity,
  verifyAdmin,
} from '@/lib/database';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Area, AreaChart,
} from 'recharts';
import {
  ArrowLeft, Users, Package, ShoppingCart, MessageCircle, Tag, TrendingUp,
  Search, Trash2, ShieldCheck, ShieldOff, Loader2, ShieldAlert, ChevronDown,
  ChevronUp, Calendar, MapPin, Star, AlertTriangle, DollarSign, Clock, Phone,
  CheckCircle2, XCircle, BarChart3, ArrowUpRight, ArrowDownRight, RefreshCw,
} from 'lucide-react';

/* ────────────────────────── types ─────────────────────────── */
interface DashboardStats {
  totalUsers: number;
  totalProducts: number;
  activeListings: number;
  soldProducts: number;
  totalOffers: number;
  pendingOffers: number;
  acceptedOffers: number;
  rejectedOffers: number;
  totalConversations: number;
  totalMessages: number;
}

type Tab = 'dashboard' | 'users' | 'products' | 'transactions';

const PIE_COLORS = ['#F57799', '#FB9B8F', '#60a5fa', '#34d399', '#fbbf24', '#a78bfa', '#f87171', '#38bdf8'];

/* ────────────────────── helper fns ────────────────────── */
function groupByMonth(items: { created_at: string }[]): Record<string, number> {
  const map: Record<string, number> = {};
  items.forEach((item) => {
    const d = new Date(item.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    map[key] = (map[key] || 0) + 1;
  });
  return map;
}

function buildMonthLabels(months: string[]): string[] {
  if (months.length === 0) return [];
  const sorted = [...new Set(months)].sort();
  const start = new Date(sorted[0] + '-01');
  const end = new Date(sorted[sorted.length - 1] + '-01');
  const labels: string[] = [];
  const cur = new Date(start);
  while (cur <= end) {
    labels.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
    cur.setMonth(cur.getMonth() + 1);
  }
  return labels;
}

function formatMonth(key: string) {
  const [, m] = key.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[parseInt(m) - 1]} ${key.slice(2, 4)}`;
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

/* ────────────────────── component ─────────────────────── */
export default function AdminPage() {
  const { user, loading: authLoading, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [verified, setVerified] = useState(false);
  const [verifying, setVerifying] = useState(true);

  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<DbProfile[]>([]);
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [offers, setOffers] = useState<DbOfferWithDetails[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  /* Chart data */
  const [userTimelineData, setUserTimelineData] = useState<any[]>([]);
  const [productTimelineData, setProductTimelineData] = useState<any[]>([]);
  const [offerTimelineData, setOfferTimelineData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any>(null);

  /* Filters */
  const [userSearch, setUserSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [productFilter, setProductFilter] = useState<'all' | 'active' | 'sold'>('all');
  const [offerFilter, setOfferFilter] = useState<'all' | 'pending' | 'accepted' | 'rejected'>('all');
  const [offerSearch, setOfferSearch] = useState('');
  const [expandedUser, setExpandedUser] = useState<string | null>(null);

  /* Confirm dialogs */
  const [confirmAction, setConfirmAction] = useState<{
    type: 'delete-user' | 'delete-product' | 'toggle-role';
    id: string;
    name: string;
    extra?: string;
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  /* ── Verify admin ── */
  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/', { replace: true }); return; }
    verifyAdmin(user.id).then((ok) => {
      if (!ok) navigate('/', { replace: true }); else setVerified(true);
      setVerifying(false);
    });
  }, [user, authLoading, navigate]);

  /* ── Load data when tab changes ── */
  const loadTabData = async (tab: Tab) => {
    setLoadingData(true);
    try {
      if (tab === 'dashboard') {
        const [s, userTl, prodTl, offerTl, catData, recent] = await Promise.all([
          adminFetchStats(),
          adminFetchUserTimeline(),
          adminFetchProductTimeline(),
          adminFetchOfferTimeline(),
          adminFetchCategoryDistribution(),
          adminFetchRecentActivity(),
        ]);
        setStats(s);
        setRecentActivity(recent);

        // User growth chart
        const userByMonth = groupByMonth(userTl);
        const prodByMonth = groupByMonth(prodTl);
        const allMonths = buildMonthLabels([
          ...Object.keys(userByMonth),
          ...Object.keys(prodByMonth),
        ]);
        setUserTimelineData(
          allMonths.map((m) => ({ month: formatMonth(m), users: userByMonth[m] || 0 }))
        );
        setProductTimelineData(
          allMonths.map((m) => ({ month: formatMonth(m), products: prodByMonth[m] || 0 }))
        );

        // Offer timeline grouped by month + status
        const offerMap: Record<string, { pending: number; accepted: number; rejected: number }> = {};
        offerTl.forEach((o: any) => {
          const d = new Date(o.created_at);
          const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
          if (!offerMap[key]) offerMap[key] = { pending: 0, accepted: 0, rejected: 0 };
          if (o.status === 'pending') offerMap[key].pending++;
          else if (o.status === 'accepted') offerMap[key].accepted++;
          else if (o.status === 'rejected') offerMap[key].rejected++;
        });
        const offerMonths = buildMonthLabels(Object.keys(offerMap));
        setOfferTimelineData(
          offerMonths.map((m) => ({
            month: formatMonth(m),
            pending: offerMap[m]?.pending || 0,
            accepted: offerMap[m]?.accepted || 0,
            rejected: offerMap[m]?.rejected || 0,
          }))
        );

        // Category pie
        const catMap: Record<string, number> = {};
        catData.forEach((p: any) => { catMap[p.category] = (catMap[p.category] || 0) + 1; });
        setCategoryData(
          Object.entries(catMap)
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
        );
      } else if (tab === 'users') {
        const u = await adminFetchAllUsers();
        setUsers(u);
      } else if (tab === 'products') {
        const p = await adminFetchAllProducts();
        setProducts(p);
      } else if (tab === 'transactions') {
        const o = await adminFetchAllOffers();
        setOffers(o);
      }
    } catch (err) {
      console.error('Admin data load error:', err);
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (!verified) return;
    loadTabData(activeTab);
  }, [activeTab, verified]);

  /* ── Filtered lists ── */
  const filteredUsers = useMemo(() => {
    if (!userSearch.trim()) return users;
    const q = userSearch.toLowerCase();
    return users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.role.toLowerCase().includes(q)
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

  const filteredOffers = useMemo(() => {
    let list = offers;
    if (offerFilter !== 'all') list = list.filter((o) => o.status === offerFilter);
    if (offerSearch.trim()) {
      const q = offerSearch.toLowerCase();
      list = list.filter(
        (o) =>
          (o.buyer as any)?.name?.toLowerCase()?.includes(q) ||
          (o.product as any)?.title?.toLowerCase()?.includes(q) ||
          (o.product as any)?.seller?.name?.toLowerCase()?.includes(q)
      );
    }
    return list;
  }, [offers, offerFilter, offerSearch]);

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
        setUsers((prev) => prev.map((u) => (u.id === confirmAction.id ? { ...u, role: newRole } : u)));
      }
    } catch (err) {
      console.error('Admin action failed:', err);
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  /* ── Guards ── */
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
        <button onClick={() => navigate('/')} className="px-5 py-2 bg-[#FB9B8F] text-white rounded-full text-sm font-semibold hover:shadow-lg transition-all">
          Go Home
        </button>
      </div>
    );
  }

  /* ────────────────────────── RENDER ─────────────────────────── */
  return (
    <div className="min-h-screen bg-stone-50">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-sm">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/')} className="p-2 rounded-xl hover:bg-stone-100 transition-colors">
              <ArrowLeft className="w-5 h-5 text-stone-600" />
            </button>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-[#F57799]" />
              <h1 className="text-lg font-bold bg-gradient-to-r from-[#F57799] to-[#FB9B8F] bg-clip-text text-transparent">
                Admin Panel
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => loadTabData(activeTab)} disabled={loadingData}
              className="p-2 rounded-xl hover:bg-stone-100 transition-colors" title="Refresh data">
              <RefreshCw className={`w-4 h-4 text-stone-500 ${loadingData ? 'animate-spin' : ''}`} />
            </button>
            <div className="flex items-center gap-2">
              <img src={user!.avatar_url} alt={user!.name} className="w-7 h-7 rounded-full object-cover" />
              <span className="text-sm font-medium text-stone-700 hidden sm:block">{user!.name}</span>
              <span className="text-[10px] font-bold text-white bg-[#F57799] px-2 py-0.5 rounded-full uppercase">Admin</span>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* ── Tabs ── */}
        <div className="flex items-center gap-1 bg-stone-100 rounded-2xl p-1 mb-6 w-fit overflow-x-auto">
          {([
            { key: 'dashboard', label: 'Dashboard', icon: BarChart3 },
            { key: 'users', label: 'Users', icon: Users },
            { key: 'products', label: 'Products', icon: Package },
            { key: 'transactions', label: 'Transactions', icon: DollarSign },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === key
                  ? 'bg-gradient-to-r from-[#FB9B8F] to-[#F57799] text-white shadow-sm'
                  : 'text-stone-500 hover:text-stone-700'
              }`}>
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
            {/* ═══════════════════ DASHBOARD TAB ═══════════════════ */}
            {activeTab === 'dashboard' && stats && (
              <div className="space-y-6">
                {/* ── Stat Cards ── */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                  {[
                    { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'from-blue-500 to-blue-600' },
                    { label: 'Active Listings', value: stats.activeListings, icon: Tag, color: 'from-emerald-500 to-emerald-600' },
                    { label: 'Sold Items', value: stats.soldProducts, icon: ShoppingCart, color: 'from-amber-500 to-amber-600' },
                    { label: 'Pending Offers', value: stats.pendingOffers, icon: Clock, color: 'from-orange-500 to-orange-600' },
                    { label: 'Messages', value: stats.totalMessages, icon: MessageCircle, color: 'from-cyan-500 to-cyan-600' },
                  ].map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="bg-white rounded-2xl border border-stone-200 p-5 hover:shadow-md transition-shadow">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${color} flex items-center justify-center mb-3`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <p className="text-2xl font-bold text-stone-800">{value.toLocaleString()}</p>
                      <p className="text-xs text-stone-500 mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>

                {/* ── Offer Status Summary ── */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-purple-50 flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-purple-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-stone-800">{stats.totalOffers}</p>
                      <p className="text-xs text-stone-500">Total Offers</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center">
                      <Clock className="w-6 h-6 text-amber-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-amber-600">{stats.pendingOffers}</p>
                      <p className="text-xs text-stone-500">Pending</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center">
                      <CheckCircle2 className="w-6 h-6 text-emerald-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-emerald-600">{stats.acceptedOffers}</p>
                      <p className="text-xs text-stone-500">Accepted</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center">
                      <XCircle className="w-6 h-6 text-red-500" />
                    </div>
                    <div>
                      <p className="text-2xl font-bold text-red-600">{stats.rejectedOffers}</p>
                      <p className="text-xs text-stone-500">Rejected</p>
                    </div>
                  </div>
                </div>

                {/* ── Charts Row 1: User Growth + Product Listings ── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-stone-200 p-6">
                    <h3 className="text-sm font-bold text-stone-700 mb-4 flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-500" /> User Growth
                    </h3>
                    {userTimelineData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={250}>
                        <AreaChart data={userTimelineData}>
                          <defs>
                            <linearGradient id="userGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" />
                          <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#a8a29e" />
                          <YAxis tick={{ fontSize: 11 }} stroke="#a8a29e" allowDecimals={false} />
                          <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7e5e4', fontSize: 12 }} />
                          <Area type="monotone" dataKey="users" stroke="#60a5fa" fill="url(#userGrad)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-[250px] flex items-center justify-center text-stone-400 text-sm">No data yet</div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200 p-6">
                    <h3 className="text-sm font-bold text-stone-700 mb-4 flex items-center gap-2">
                      <Package className="w-4 h-4 text-emerald-500" /> Products Listed Over Time
                    </h3>
                    {productTimelineData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={250}>
                        <AreaChart data={productTimelineData}>
                          <defs>
                            <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" />
                          <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#a8a29e" />
                          <YAxis tick={{ fontSize: 11 }} stroke="#a8a29e" allowDecimals={false} />
                          <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7e5e4', fontSize: 12 }} />
                          <Area type="monotone" dataKey="products" stroke="#34d399" fill="url(#prodGrad)" strokeWidth={2} />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-[250px] flex items-center justify-center text-stone-400 text-sm">No data yet</div>
                    )}
                  </div>
                </div>

                {/* ── Charts Row 2: Offer Breakdown + Category Pie ── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-2xl border border-stone-200 p-6">
                    <h3 className="text-sm font-bold text-stone-700 mb-4 flex items-center gap-2">
                      <DollarSign className="w-4 h-4 text-purple-500" /> Offers by Status (Monthly)
                    </h3>
                    {offerTimelineData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={250}>
                        <BarChart data={offerTimelineData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f1f1f1" />
                          <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#a8a29e" />
                          <YAxis tick={{ fontSize: 11 }} stroke="#a8a29e" allowDecimals={false} />
                          <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7e5e4', fontSize: 12 }} />
                          <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                          <Bar dataKey="pending" stackId="a" fill="#fbbf24" name="Pending" />
                          <Bar dataKey="accepted" stackId="a" fill="#34d399" name="Accepted" />
                          <Bar dataKey="rejected" stackId="a" fill="#f87171" radius={[4, 4, 0, 0]} name="Rejected" />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-[250px] flex items-center justify-center text-stone-400 text-sm">No data yet</div>
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-stone-200 p-6">
                    <h3 className="text-sm font-bold text-stone-700 mb-4 flex items-center gap-2">
                      <Tag className="w-4 h-4 text-rose-500" /> Product Categories
                    </h3>
                    {categoryData.length > 0 ? (
                      <div className="flex items-center gap-4">
                        <ResponsiveContainer width="50%" height={250}>
                          <PieChart>
                            <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value">
                              {categoryData.map((_, idx) => (
                                <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e7e5e4', fontSize: 12 }} />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="flex-1 space-y-1.5 max-h-[250px] overflow-y-auto pr-1">
                          {categoryData.map((cat, idx) => (
                            <div key={cat.name} className="flex items-center gap-2 text-xs">
                              <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                              <span className="text-stone-600 truncate flex-1">{cat.name}</span>
                              <span className="font-semibold text-stone-800">{cat.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="h-[250px] flex items-center justify-center text-stone-400 text-sm">No data yet</div>
                    )}
                  </div>
                </div>

                {/* ── Recent Activity Feed ── */}
                {recentActivity && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="bg-white rounded-2xl border border-stone-200 p-5">
                      <h3 className="text-sm font-bold text-stone-700 mb-3 flex items-center gap-2">
                        <Users className="w-4 h-4 text-blue-500" /> Recent Sign-ups
                      </h3>
                      <div className="space-y-3">
                        {recentActivity.recentUsers.length === 0 ? (
                          <p className="text-sm text-stone-400 text-center py-4">No users yet</p>
                        ) : recentActivity.recentUsers.map((u: any) => (
                          <div key={u.id} className="flex items-center gap-3">
                            <img src={u.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-stone-800 truncate">{u.name}</p>
                              <p className="text-[11px] text-stone-400 truncate">{u.email}</p>
                            </div>
                            <span className="text-[10px] text-stone-400 whitespace-nowrap">{timeAgo(u.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-stone-200 p-5">
                      <h3 className="text-sm font-bold text-stone-700 mb-3 flex items-center gap-2">
                        <Package className="w-4 h-4 text-emerald-500" /> Recent Listings
                      </h3>
                      <div className="space-y-3">
                        {recentActivity.recentProducts.length === 0 ? (
                          <p className="text-sm text-stone-400 text-center py-4">No products yet</p>
                        ) : recentActivity.recentProducts.map((p: any) => (
                          <div key={p.id} className="flex items-center gap-3">
                            {p.image_url ? (
                              <img src={p.image_url} alt="" className="w-10 h-10 rounded-lg object-cover" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-stone-100 flex items-center justify-center">
                                <Package className="w-5 h-5 text-stone-300" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-stone-800 truncate">{p.title}</p>
                              <p className="text-[11px] text-stone-400">Rs {p.price} · by {p.seller?.name || 'Unknown'}</p>
                            </div>
                            <span className="text-[10px] text-stone-400 whitespace-nowrap">{timeAgo(p.created_at)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white rounded-2xl border border-stone-200 p-5">
                      <h3 className="text-sm font-bold text-stone-700 mb-3 flex items-center gap-2">
                        <DollarSign className="w-4 h-4 text-purple-500" /> Recent Offers
                      </h3>
                      <div className="space-y-3">
                        {recentActivity.recentOffers.length === 0 ? (
                          <p className="text-sm text-stone-400 text-center py-4">No offers yet</p>
                        ) : recentActivity.recentOffers.map((o: any) => (
                          <div key={o.id} className="flex items-center gap-3">
                            <img src={o.buyer?.avatar_url || ''} alt="" className="w-8 h-8 rounded-full object-cover" />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-stone-800 truncate">
                                Rs {o.amount} on {o.product?.title || '?'}
                              </p>
                              <p className="text-[11px] text-stone-400 truncate">by {o.buyer?.name || 'Unknown'}</p>
                            </div>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                              o.status === 'accepted' ? 'bg-emerald-100 text-emerald-700'
                                : o.status === 'rejected' ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}>{o.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick Nav */}
                <div className="bg-white rounded-2xl border border-stone-200 p-6">
                  <h3 className="text-sm font-bold text-stone-700 mb-3">Quick Actions</h3>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={() => setActiveTab('users')} className="px-4 py-2 bg-stone-100 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-200 transition-colors">Manage Users →</button>
                    <button onClick={() => setActiveTab('products')} className="px-4 py-2 bg-stone-100 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-200 transition-colors">Manage Products →</button>
                    <button onClick={() => setActiveTab('transactions')} className="px-4 py-2 bg-stone-100 rounded-xl text-sm font-medium text-stone-700 hover:bg-stone-200 transition-colors">View Transactions →</button>
                  </div>
                </div>
              </div>
            )}

            {/* ═══════════════════ USERS TAB ═══════════════════ */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-stone-800">
                    Users <span className="text-sm font-normal text-stone-400">({filteredUsers.length})</span>
                  </h2>
                  <div className="relative w-full sm:w-72">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                    <input type="text" placeholder="Search name, email, or role…" value={userSearch} onChange={(e) => setUserSearch(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40" />
                  </div>
                </div>

                {/* Overview cards */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-stone-800">{users.length}</p>
                    <p className="text-xs text-stone-500">Total Users</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-[#F57799]">{users.filter(u => u.role === 'admin').length}</p>
                    <p className="text-xs text-stone-500">Admins</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-emerald-600">{users.filter(u => u.onboarded).length}</p>
                    <p className="text-xs text-stone-500">Onboarded</p>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                  <div className="hidden md:grid grid-cols-[2fr_2fr_1fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3 bg-stone-50 border-b border-stone-200 text-xs font-semibold text-stone-500 uppercase">
                    <span>Name</span><span>Email</span><span>Phone</span><span>Role</span><span>Location</span><span>Joined</span><span className="text-right">Actions</span>
                  </div>
                  {filteredUsers.length === 0 ? (
                    <div className="px-5 py-12 text-center text-stone-400 text-sm">No users found.</div>
                  ) : (
                    filteredUsers.map((u) => (
                      <div key={u.id} className="border-b border-stone-100 last:border-0">
                        {/* Desktop */}
                        <div className="hidden md:grid grid-cols-[2fr_2fr_1fr_1fr_1fr_1fr_auto] gap-4 px-5 py-3.5 items-center hover:bg-stone-50/60 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            <img src={u.avatar_url} alt={u.name} className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                            <div className="min-w-0">
                              <span className="text-sm font-medium text-stone-800 truncate block">{u.name}</span>
                              {!u.onboarded && <span className="text-[9px] text-amber-600 bg-amber-50 px-1 rounded">Not onboarded</span>}
                            </div>
                          </div>
                          <span className="text-sm text-stone-600 truncate">{u.email}</span>
                          <span className="text-sm text-stone-500 truncate">{u.phone_number || '—'}</span>
                          <span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                              u.role === 'admin' ? 'bg-[#F57799]/10 text-[#F57799]' : 'bg-stone-100 text-stone-500'
                            }`}>{u.role}</span>
                          </span>
                          <span className="text-sm text-stone-500 truncate">{u.location || '—'}</span>
                          <span className="text-xs text-stone-400">{new Date(u.created_at).toLocaleDateString()}</span>
                          <div className="flex items-center gap-1 justify-end">
                            <button onClick={() => setConfirmAction({ type: 'toggle-role', id: u.id, name: u.name, extra: u.role })}
                              className="p-2 rounded-lg hover:bg-stone-100 transition-colors"
                              title={u.role === 'admin' ? 'Demote to user' : 'Promote to admin'}>
                              {u.role === 'admin' ? <ShieldOff className="w-4 h-4 text-amber-500" /> : <ShieldCheck className="w-4 h-4 text-emerald-500" />}
                            </button>
                            <button onClick={() => setConfirmAction({ type: 'delete-user', id: u.id, name: u.name })}
                              className="p-2 rounded-lg hover:bg-red-50 transition-colors" title="Delete user">
                              <Trash2 className="w-4 h-4 text-red-400" />
                            </button>
                          </div>
                        </div>

                        {/* Mobile */}
                        <div className="md:hidden px-4 py-3">
                          <button onClick={() => setExpandedUser(expandedUser === u.id ? null : u.id)} className="flex items-center justify-between w-full">
                            <div className="flex items-center gap-3 min-w-0">
                              <img src={u.avatar_url} alt={u.name} className="w-9 h-9 rounded-full object-cover" />
                              <div className="text-left min-w-0">
                                <p className="text-sm font-medium text-stone-800 truncate">{u.name}</p>
                                <p className="text-xs text-stone-500 truncate">{u.email}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                u.role === 'admin' ? 'bg-[#F57799]/10 text-[#F57799]' : 'bg-stone-100 text-stone-500'
                              }`}>{u.role}</span>
                              {expandedUser === u.id ? <ChevronUp className="w-4 h-4 text-stone-400" /> : <ChevronDown className="w-4 h-4 text-stone-400" />}
                            </div>
                          </button>
                          {expandedUser === u.id && (
                            <div className="mt-3 pl-12 space-y-2 text-sm text-stone-600">
                              <div className="flex items-center gap-2"><Phone className="w-3.5 h-3.5" /><span>{u.phone_number || 'No phone'}</span></div>
                              <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5" /><span>{u.location || 'Not set'}</span></div>
                              <div className="flex items-center gap-2"><Calendar className="w-3.5 h-3.5" /><span>Joined {new Date(u.created_at).toLocaleDateString()}</span></div>
                              <div className="flex items-center gap-2"><Star className="w-3.5 h-3.5" /><span>Rating: {u.rating} ({u.reviews_count} reviews)</span></div>
                              <div className="flex gap-2 pt-2">
                                <button onClick={() => setConfirmAction({ type: 'toggle-role', id: u.id, name: u.name, extra: u.role })}
                                  className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-100 rounded-lg text-xs font-medium hover:bg-stone-200 transition-colors">
                                  {u.role === 'admin' ? <><ShieldOff className="w-3.5 h-3.5 text-amber-500" /> Demote</> : <><ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Promote</>}
                                </button>
                                <button onClick={() => setConfirmAction({ type: 'delete-user', id: u.id, name: u.name })}
                                  className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 rounded-lg text-xs font-medium text-red-600 hover:bg-red-100 transition-colors">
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

            {/* ═══════════════════ PRODUCTS TAB ═══════════════════ */}
            {activeTab === 'products' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-stone-800">
                    Products <span className="text-sm font-normal text-stone-400">({filteredProducts.length})</span>
                  </h2>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                    <div className="flex items-center bg-stone-100 rounded-xl p-0.5">
                      {(['all', 'active', 'sold'] as const).map((f) => (
                        <button key={f} onClick={() => setProductFilter(f)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${
                            productFilter === f ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500'
                          }`}>{f}</button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input type="text" placeholder="Search products…" value={productSearch} onChange={(e) => setProductSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40" />
                    </div>
                  </div>
                </div>

                {/* Product summary cards */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-stone-800">{products.length}</p>
                    <p className="text-xs text-stone-500">Total Products</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-emerald-600">{products.filter(p => !p.is_sold).length}</p>
                    <p className="text-xs text-stone-500">Active</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-amber-600">{products.filter(p => p.is_sold).length}</p>
                    <p className="text-xs text-stone-500">Sold</p>
                  </div>
                </div>

                {/* Product table */}
                <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                  <div className="hidden lg:grid grid-cols-[3fr_1fr_1fr_1.5fr_1fr_1fr_auto] gap-3 px-5 py-3 bg-stone-50 border-b border-stone-200 text-xs font-semibold text-stone-500 uppercase">
                    <span>Product</span><span>Price</span><span>Condition</span><span>Seller</span><span>Category</span><span>Status</span><span className="text-right">Actions</span>
                  </div>
                  {filteredProducts.length === 0 ? (
                    <div className="px-5 py-12 text-center text-stone-400 text-sm">No products found.</div>
                  ) : (
                    filteredProducts.map((p) => (
                      <div key={p.id} className="border-b border-stone-100 last:border-0">
                        {/* Desktop row */}
                        <div className="hidden lg:grid grid-cols-[3fr_1fr_1fr_1.5fr_1fr_1fr_auto] gap-3 px-5 py-3 items-center hover:bg-stone-50/60 transition-colors">
                          <div className="flex items-center gap-3 min-w-0">
                            {p.image_url ? (
                              <img src={p.image_url} alt={p.title} className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-stone-100 flex items-center justify-center flex-shrink-0">
                                <Package className="w-5 h-5 text-stone-300" />
                              </div>
                            )}
                            <span className="text-sm font-medium text-stone-800 truncate">{p.title}</span>
                          </div>
                          <span className="text-sm font-semibold text-[#F57799]">Rs {p.price.toLocaleString()}</span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full w-fit ${
                            p.condition === 'New' ? 'bg-emerald-100 text-emerald-700'
                              : p.condition === 'Like New' ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}>{p.condition}</span>
                          <div className="flex items-center gap-2 min-w-0">
                            <img src={(p.seller as any)?.avatar_url || ''} alt="" className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                            <span className="text-sm text-stone-600 truncate">{(p.seller as any)?.name || 'Unknown'}</span>
                          </div>
                          <span className="text-xs text-stone-500">{p.category}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full w-fit ${
                            p.is_sold ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                          }`}>{p.is_sold ? 'SOLD' : 'ACTIVE'}</span>
                          <div className="flex justify-end">
                            <button onClick={() => setConfirmAction({ type: 'delete-product', id: p.id, name: p.title })}
                              className="p-2 rounded-lg hover:bg-red-50 transition-colors" title="Delete">
                              <Trash2 className="w-4 h-4 text-red-400" />
                            </button>
                          </div>
                        </div>

                        {/* Mobile card */}
                        <div className="lg:hidden px-4 py-3">
                          <div className="flex items-start gap-3">
                            {p.image_url ? (
                              <img src={p.image_url} alt={p.title} className="w-14 h-14 rounded-xl object-cover flex-shrink-0" />
                            ) : (
                              <div className="w-14 h-14 rounded-xl bg-stone-100 flex items-center justify-center flex-shrink-0">
                                <Package className="w-6 h-6 text-stone-300" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-stone-800 truncate">{p.title}</p>
                              <div className="flex items-center gap-2 mt-1">
                                <span className="text-sm font-bold text-[#F57799]">Rs {p.price.toLocaleString()}</span>
                                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                                  p.is_sold ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
                                }`}>{p.is_sold ? 'SOLD' : 'ACTIVE'}</span>
                              </div>
                              <div className="flex items-center gap-2 mt-1.5 text-xs text-stone-500">
                                <span>{p.category}</span><span>·</span><span>{(p.seller as any)?.name || 'Unknown'}</span>
                              </div>
                            </div>
                            <button onClick={() => setConfirmAction({ type: 'delete-product', id: p.id, name: p.title })}
                              className="p-2 rounded-lg hover:bg-red-50 transition-colors flex-shrink-0">
                              <Trash2 className="w-4 h-4 text-red-400" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ═══════════════════ TRANSACTIONS TAB ═══════════════════ */}
            {activeTab === 'transactions' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-stone-800">
                    Transactions <span className="text-sm font-normal text-stone-400">({filteredOffers.length})</span>
                  </h2>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                    <div className="flex items-center bg-stone-100 rounded-xl p-0.5">
                      {(['all', 'pending', 'accepted', 'rejected'] as const).map((f) => (
                        <button key={f} onClick={() => setOfferFilter(f)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${
                            offerFilter === f ? 'bg-white text-stone-800 shadow-sm' : 'text-stone-500'
                          }`}>{f}</button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
                      <input type="text" placeholder="Search buyer, seller, product…" value={offerSearch} onChange={(e) => setOfferSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FB9B8F]/40" />
                    </div>
                  </div>
                </div>

                {/* Transaction summary */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-stone-800">{offers.length}</p>
                    <p className="text-xs text-stone-500">Total Offers</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-amber-600">{offers.filter(o => o.status === 'pending').length}</p>
                    <p className="text-xs text-stone-500">Pending</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-emerald-600">{offers.filter(o => o.status === 'accepted').length}</p>
                    <p className="text-xs text-stone-500">Accepted</p>
                  </div>
                  <div className="bg-white rounded-2xl border border-stone-200 p-4 text-center">
                    <p className="text-2xl font-bold text-red-600">{offers.filter(o => o.status === 'rejected').length}</p>
                    <p className="text-xs text-stone-500">Rejected</p>
                  </div>
                </div>

                {/* Total revenue bar */}
                {offers.filter(o => o.status === 'accepted').length > 0 && (
                  <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-2xl p-5 text-white flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                      <DollarSign className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="text-sm opacity-80">Total Accepted Transaction Value</p>
                      <p className="text-2xl font-bold">
                        Rs {offers.filter(o => o.status === 'accepted').reduce((sum, o) => sum + o.amount, 0).toLocaleString()}
                      </p>
                    </div>
                  </div>
                )}

                {/* Transaction table */}
                <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                  <div className="hidden lg:grid grid-cols-[2fr_2fr_2fr_1fr_1fr_1fr_1fr] gap-3 px-5 py-3 bg-stone-50 border-b border-stone-200 text-xs font-semibold text-stone-500 uppercase">
                    <span>Product</span><span>Buyer</span><span>Seller</span><span>Amount</span><span>Type</span><span>Status</span><span>Date</span>
                  </div>
                  {filteredOffers.length === 0 ? (
                    <div className="px-5 py-12 text-center text-stone-400 text-sm">No transactions found.</div>
                  ) : (
                    filteredOffers.map((o) => {
                      const product = o.product as any;
                      const buyer = o.buyer as any;
                      const seller = product?.seller;

                      return (
                        <div key={o.id} className="border-b border-stone-100 last:border-0">
                          {/* Desktop */}
                          <div className="hidden lg:grid grid-cols-[2fr_2fr_2fr_1fr_1fr_1fr_1fr] gap-3 px-5 py-3.5 items-center hover:bg-stone-50/60 transition-colors">
                            <div className="flex items-center gap-2 min-w-0">
                              {product?.image_url ? (
                                <img src={product.image_url} alt="" className="w-8 h-8 rounded-lg object-cover flex-shrink-0" />
                              ) : (
                                <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center flex-shrink-0">
                                  <Package className="w-4 h-4 text-stone-300" />
                                </div>
                              )}
                              <span className="text-sm text-stone-800 truncate">{product?.title || '—'}</span>
                            </div>
                            <div className="flex items-center gap-2 min-w-0">
                              <img src={buyer?.avatar_url || ''} alt="" className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm text-stone-800 truncate">{buyer?.name || '—'}</p>
                                <p className="text-[10px] text-stone-400 truncate">{buyer?.email || ''}</p>
                                {buyer?.phone_number && <p className="text-[10px] text-stone-400 truncate flex items-center gap-0.5"><Phone className="w-2.5 h-2.5" />{buyer.phone_number}</p>}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 min-w-0">
                              <img src={seller?.avatar_url || ''} alt="" className="w-6 h-6 rounded-full object-cover flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm text-stone-800 truncate">{seller?.name || '—'}</p>
                                <p className="text-[10px] text-stone-400 truncate">{seller?.email || ''}</p>
                                {seller?.phone_number && <p className="text-[10px] text-stone-400 truncate flex items-center gap-0.5"><Phone className="w-2.5 h-2.5" />{seller.phone_number}</p>}
                              </div>
                            </div>
                            <span className="text-sm font-semibold text-stone-800">Rs {o.amount.toLocaleString()}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full w-fit uppercase ${
                              o.offer_type === 'direct' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                            }`}>{o.offer_type}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full w-fit capitalize ${
                              o.status === 'accepted' ? 'bg-emerald-100 text-emerald-700'
                                : o.status === 'rejected' ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-700'
                            }`}>{o.status}</span>
                            <span className="text-xs text-stone-400">{new Date(o.created_at).toLocaleDateString()}</span>
                          </div>

                          {/* Mobile card */}
                          <div className="lg:hidden px-4 py-3 space-y-2">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                {product?.image_url ? (
                                  <img src={product.image_url} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                                ) : (
                                  <div className="w-10 h-10 rounded-lg bg-stone-100 flex items-center justify-center flex-shrink-0">
                                    <Package className="w-5 h-5 text-stone-300" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <p className="text-sm font-medium text-stone-800 truncate">{product?.title || '—'}</p>
                                  <p className="text-xs text-stone-500">Rs {o.amount.toLocaleString()}</p>
                                </div>
                              </div>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize flex-shrink-0 ${
                                o.status === 'accepted' ? 'bg-emerald-100 text-emerald-700'
                                  : o.status === 'rejected' ? 'bg-red-100 text-red-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}>{o.status}</span>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-stone-500 pl-12">
                              <div className="flex items-center gap-1">
                                <ArrowUpRight className="w-3 h-3 text-blue-500" />
                                <span className="truncate">{buyer?.name || '?'}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <ArrowDownRight className="w-3 h-3 text-emerald-500" />
                                <span className="truncate">{seller?.name || '?'}</span>
                              </div>
                              <span className="ml-auto">{timeAgo(o.created_at)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Confirm Modal ── */}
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
                <>Are you sure you want to <strong>delete</strong> user <strong>{confirmAction.name}</strong>? This will remove all their data permanently.</>
              )}
              {confirmAction.type === 'delete-product' && (
                <>Are you sure you want to <strong>delete</strong> product <strong>{confirmAction.name}</strong>? This cannot be undone.</>
              )}
              {confirmAction.type === 'toggle-role' && (
                <>{confirmAction.extra === 'admin'
                  ? `Demote ${confirmAction.name} from admin to regular user?`
                  : `Promote ${confirmAction.name} to admin? They will have full admin access.`}</>
              )}
            </p>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setConfirmAction(null)} disabled={actionLoading}
                className="flex-1 px-4 py-2.5 bg-stone-100 text-stone-700 rounded-xl text-sm font-semibold hover:bg-stone-200 transition-colors">Cancel</button>
              <button onClick={handleConfirm} disabled={actionLoading}
                className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all flex items-center justify-center gap-2 ${
                  confirmAction.type === 'toggle-role' && confirmAction.extra !== 'admin'
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : 'bg-red-500 hover:bg-red-600'
                }`}>
                {actionLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                {confirmAction.type === 'delete-user' && 'Delete User'}
                {confirmAction.type === 'delete-product' && 'Delete Product'}
                {confirmAction.type === 'toggle-role' && (confirmAction.extra === 'admin' ? 'Demote' : 'Promote')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
