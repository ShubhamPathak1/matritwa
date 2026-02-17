import { supabase } from './supabase';

// ─── Types ───────────────────────────────────────────────────────────
export interface DbProfile {
  id: string;
  name: string;
  email: string;
  avatar_url: string;
  rating: number;
  reviews_count: number;
  mom_since: number;
  response_time: string;
  location: string;
  phone_number: string;
  onboarded: boolean;
  role: 'user' | 'admin';
  created_at: string;
}

export interface DbHealthProfile {
  id: string;
  user_id: string;
  stage: string;
  due_date: string | null;
  baby_dob: string | null;
  num_children: string;
  health_conditions: string[];
  blood_type: string;
  allergies: string;
  doctor_name: string;
  hospital: string;
  emergency_contact: string;
  created_at: string;
}

export interface DbProduct {
  id: string;
  title: string;
  price: number;
  original_price: number;
  category: string;
  condition: string;
  size: string;
  age_range: string;
  image_url: string;
  seller_id: string;
  description: string;
  location: string;
  is_sold: boolean;
  created_at: string;
  seller?: DbProfile;
}

export interface DbConversation {
  id: string;
  product_id: string;
  buyer_id: string;
  seller_id: string;
  created_at: string;
  product?: DbProduct;
  buyer?: DbProfile;
  seller?: DbProfile;
  last_message?: DbMessage;
  unread_count?: number;
}

export interface DbMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  text: string;
  image_url: string;
  is_read: boolean;
  created_at: string;
  sender?: DbProfile;
}

export interface DbOffer {
  id: string;
  product_id: string;
  buyer_id: string;
  amount: number;
  offer_type: 'bargain' | 'direct';
  status: string;
  created_at: string;
}

export interface DbAppointment {
  id: string;
  user_id: string;
  title: string;
  doctor_name: string;
  hospital: string;
  appointment_type: string;
  appointment_date: string;
  notes: string;
  is_completed: boolean;
  created_at: string;
}

export interface DbVaccineRecord {
  id: string;
  user_id: string;
  vaccine_name: string;
  scheduled_age: string;
  status: string;
  given_date: string | null;
  notes: string;
  created_at: string;
}

export interface DbHealthLog {
  id: string;
  user_id: string;
  log_date: string;
  mood: string;
  energy: string;
  symptoms: string[];
  weight_kg: number | null;
  bp_systolic: number | null;
  bp_diastolic: number | null;
  sleep_hours: number | null;
  water_glasses: number;
  notes: string;
  created_at: string;
}

export interface DbHealthRecord {
  id: string;
  user_id: string;
  title: string;
  record_type: string;
  record_date: string;
  doctor_name: string;
  hospital: string;
  file_url: string;
  notes: string;
  created_at: string;
}

// ─── Products ────────────────────────────────────────────────────────
export async function fetchProducts(filters?: {
  category?: string;
  condition?: string;
  search?: string;
  priceMin?: number;
  priceMax?: number;
  sortBy?: string;
}) {
  let query = supabase
    .from('products')
    .select('*, seller:profiles!seller_id(*)')
    .eq('is_sold', false);

  if (filters?.category) {
    query = query.eq('category', filters.category);
  }
  if (filters?.condition) {
    query = query.eq('condition', filters.condition);
  }
  if (filters?.search) {
    query = query.or(
      `title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,category.ilike.%${filters.search}%`
    );
  }
  if (filters?.priceMin !== undefined) {
    query = query.gte('price', filters.priceMin);
  }
  if (filters?.priceMax !== undefined) {
    query = query.lte('price', filters.priceMax);
  }

  switch (filters?.sortBy) {
    case 'price-low':
      query = query.order('price', { ascending: true });
      break;
    case 'price-high':
      query = query.order('price', { ascending: false });
      break;
    case 'rating':
      query = query.order('created_at', { ascending: false });
      break;
    default:
      query = query.order('created_at', { ascending: false });
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data || []) as DbProduct[];
}

export async function fetchUserListings(sellerId: string) {
  const { data, error } = await supabase
    .from('products')
    .select('*, seller:profiles!seller_id(*)')
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as DbProduct[];
}

export async function deleteProduct(productId: string) {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);
  if (error) throw error;
}

export async function fetchProduct(id: string) {
  const { data, error } = await supabase
    .from('products')
    .select('*, seller:profiles!seller_id(*)')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as DbProduct;
}

export async function createProduct(product: {
  title: string;
  price: number;
  original_price: number;
  category: string;
  condition: string;
  size?: string;
  age_range?: string;
  image_url: string;
  seller_id: string;
  description: string;
  location: string;
}) {
  const { data, error } = await supabase
    .from('products')
    .insert(product)
    .select('*, seller:profiles!seller_id(*)')
    .single();
  if (error) throw error;
  return data as DbProduct;
}

// ─── Password validation (shared frontend + backend-style) ──────────
export function validatePassword(password: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (password.length < 8) errors.push('At least 8 characters');
  if (!/[A-Z]/.test(password)) errors.push('At least one uppercase letter');
  if (!/[a-z]/.test(password)) errors.push('At least one lowercase letter');
  if (!/[0-9]/.test(password)) errors.push('At least one number');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('At least one special character');
  return { valid: errors.length === 0, errors };
}

// ─── Auth / Profiles (Supabase Auth) ─────────────────────────────────
export async function registerUser(name: string, email: string, password: string, phone_number?: string) {
  // Frontend validation (also enforced here as a safeguard)
  const { valid, errors: pwErrors } = validatePassword(password);
  if (!valid) throw new Error(pwErrors.join('. '));

  // Sign up via Supabase Auth (handles hashing, rate-limiting, email verification)
  // Profile row is NOT created here — it's created after email confirmation.
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: email.toLowerCase(),
    password,
    options: {
      data: { name, phone_number: phone_number || '' }, // stored in auth.users.raw_user_meta_data
      emailRedirectTo: `${window.location.origin}/`,
    },
  });

  if (authError) {
    if (authError.message.includes('already registered')) {
      throw new Error('An account with this email already exists');
    }
    throw new Error(authError.message);
  }

  if (!authData.user) throw new Error('Registration failed. Please try again.');

  // Don't create profile or sign in — user must verify email first.
  // Sign out the unconfirmed session so the app stays logged-out.
  await supabase.auth.signOut();
}

/**
 * Create the `profiles` row for a newly-confirmed auth user.
 * Called once after email verification on first sign-in.
 */
export async function ensureProfile(authUser: { id: string; email?: string; user_metadata?: Record<string, any> }) {
  // Check if profile already exists
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', authUser.id)
    .maybeSingle();

  if (existing) {
    // Profile exists — just fetch and return it
    return fetchProfile(authUser.id);
  }

  const name = authUser.user_metadata?.name || 'Mom';
  const email = (authUser.email || '').toLowerCase();
  const phone_number = authUser.user_metadata?.phone_number || '';

  const { data: profile, error } = await supabase
    .from('profiles')
    .insert({
      id: authUser.id,
      name,
      email,
      phone_number,
      avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=FB9B8F`,
    })
    .select()
    .single();

  if (error) throw error;
  return profile as DbProfile;
}

export async function loginUser(email: string, password: string) {
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: email.toLowerCase(),
    password,
  });

  if (authError) {
    if (authError.message.includes('Invalid login')) {
      throw new Error('Invalid email or password');
    }
    if (authError.message.includes('Email not confirmed')) {
      throw new Error('Please verify your email before signing in. Check your inbox.');
    }
    throw new Error(authError.message);
  }

  if (!authData.user) throw new Error('Login failed');

  // Ensure profile exists (creates it if this is the first login after email confirmation)
  const profile = await ensureProfile(authData.user);
  return profile;
}

export async function loginWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/`,
    },
  });
  if (error) throw new Error(error.message);
}

export async function logoutUser() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function fetchProfile(id: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data as DbProfile;
}

export async function markOnboarded(userId: string, location: string) {
  const { error } = await supabase
    .from('profiles')
    .update({ onboarded: true, location })
    .eq('id', userId);
  if (error) throw error;
}

// ─── Health Profiles ─────────────────────────────────────────────────
export async function createHealthProfile(userId: string, answers: {
  stage: string;
  due_date?: string;
  baby_dob?: string;
  num_children: string;
  health_conditions: string[];
  blood_type: string;
  allergies: string;
  doctor_name: string;
  hospital: string;
  emergency_contact: string;
  location: string;
}) {
  const { data, error } = await supabase
    .from('health_profiles')
    .insert({
      user_id: userId,
      stage: answers.stage,
      due_date: answers.due_date || null,
      baby_dob: answers.baby_dob || null,
      num_children: answers.num_children,
      health_conditions: answers.health_conditions,
      blood_type: answers.blood_type,
      allergies: answers.allergies,
      doctor_name: answers.doctor_name,
      hospital: answers.hospital,
      emergency_contact: answers.emergency_contact,
    })
    .select()
    .single();

  if (error) throw error;

  // Mark profile as onboarded
  await markOnboarded(userId, answers.location);

  return data as DbHealthProfile;
}

export async function fetchHealthProfile(userId: string) {
  const { data, error } = await supabase
    .from('health_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as DbHealthProfile | null;
}

export async function updateHealthProfile(
  userId: string,
  updates: Partial<Omit<DbHealthProfile, 'id' | 'user_id' | 'created_at'>>
) {
  const { data, error } = await supabase
    .from('health_profiles')
    .update(updates)
    .eq('user_id', userId)
    .select()
    .single();
  if (error) throw error;
  return data as DbHealthProfile;
}

export async function updateProfile(
  userId: string,
  updates: Partial<Pick<DbProfile, 'name' | 'location' | 'avatar_url' | 'phone_number'>>
) {
  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data as DbProfile;
}

// ─── Favorites ───────────────────────────────────────────────────────
export async function fetchFavorites(userId: string) {
  const { data, error } = await supabase
    .from('favorites')
    .select('product_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data || []).map((f: any) => f.product_id as string);
}

export async function addFavorite(userId: string, productId: string) {
  const { error } = await supabase
    .from('favorites')
    .insert({ user_id: userId, product_id: productId });
  if (error && !error.message.includes('duplicate')) throw error;
}

export async function removeFavorite(userId: string, productId: string) {
  const { error } = await supabase
    .from('favorites')
    .delete()
    .eq('user_id', userId)
    .eq('product_id', productId);
  if (error) throw error;
}

// ─── Conversations ───────────────────────────────────────────────────
export async function fetchConversations(userId: string) {
  const { data, error } = await supabase
    .from('conversations')
    .select(`
      *,
      product:products!product_id(*, seller:profiles!seller_id(*)),
      buyer:profiles!buyer_id(*),
      seller:profiles!seller_id(*)
    `)
    .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
    .order('created_at', { ascending: false });

  if (error) throw error;

  // Fetch last message and unread count for each conversation
  const convos = data || [];
  const enriched = await Promise.all(
    convos.map(async (c: any) => {
      const { data: msgs } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', c.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('conversation_id', c.id)
        .eq('is_read', false)
        .neq('sender_id', userId);

      return {
        ...c,
        last_message: msgs?.[0] || null,
        unread_count: count || 0,
      };
    })
  );

  return enriched as DbConversation[];
}

export async function findOrCreateConversation(productId: string, buyerId: string, sellerId: string) {
  // Check if conversation exists
  const { data: existing } = await supabase
    .from('conversations')
    .select('*')
    .eq('product_id', productId)
    .eq('buyer_id', buyerId)
    .maybeSingle();

  if (existing) return existing as DbConversation;

  const { data, error } = await supabase
    .from('conversations')
    .insert({ product_id: productId, buyer_id: buyerId, seller_id: sellerId })
    .select('*')
    .single();

  if (error) throw error;
  return data as DbConversation;
}

// ─── Messages ────────────────────────────────────────────────────────
export async function fetchMessages(conversationId: string) {
  const { data, error } = await supabase
    .from('messages')
    .select('*, sender:profiles!sender_id(*)')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []) as DbMessage[];
}

export async function sendMessage(conversationId: string, senderId: string, text: string, imageUrl?: string) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      text,
      image_url: imageUrl || '',
    })
    .select('*, sender:profiles!sender_id(*)')
    .single();

  if (error) throw error;
  return data as DbMessage;
}

export async function markMessagesAsRead(conversationId: string, userId: string) {
  const { error } = await supabase
    .from('messages')
    .update({ is_read: true })
    .eq('conversation_id', conversationId)
    .neq('sender_id', userId)
    .eq('is_read', false);

  if (error) throw error;
}

// ─── Real-time Subscriptions ─────────────────────────────────────────
export function subscribeToMessages(
  conversationId: string,
  onNewMessage: (message: DbMessage) => void
) {
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: '*',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      async (payload) => {
        // Fetch the full message with sender info
        const { data } = await supabase
          .from('messages')
          .select('*, sender:profiles!sender_id(*)')
          .eq('id', payload.new.id)
          .single();
        if (data) onNewMessage(data as DbMessage);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeToConversations(
  userId: string,
  onUpdate: () => void
) {
  const channel = supabase
    .channel(`convos:${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: '*',
        table: 'messages',
      },
      () => {
        onUpdate();
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ─── Offers ──────────────────────────────────────────────────────────

/** Check if buyer already has an active (pending) offer on this product */
export async function hasExistingOffer(productId: string, buyerId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('offers')
    .select('id')
    .eq('product_id', productId)
    .eq('buyer_id', buyerId)
    .eq('status', 'pending')
    .limit(1);
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

export async function createOffer(
  productId: string,
  buyerId: string,
  amount: number,
  offerType: 'bargain' | 'direct' = 'bargain'
) {
  // Prevent duplicate offers
  const exists = await hasExistingOffer(productId, buyerId);
  if (exists) throw new Error('You already have a pending offer on this item.');

  const { data, error } = await supabase
    .from('offers')
    .insert({ product_id: productId, buyer_id: buyerId, amount, offer_type: offerType })
    .select()
    .single();

  if (error) throw error;
  return data as DbOffer;
}

export async function fetchOffersForProduct(productId: string) {
  const { data, error } = await supabase
    .from('offers')
    .select('*')
    .eq('product_id', productId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as DbOffer[];
}

export interface DbOfferWithDetails extends DbOffer {
  buyer?: DbProfile;
  product?: DbProduct;
}

export async function fetchOffersForSeller(sellerId: string) {
  // Fetch all products by this seller, then all offers on those products
  const { data: products, error: prodErr } = await supabase
    .from('products')
    .select('id')
    .eq('seller_id', sellerId);

  if (prodErr) throw prodErr;
  if (!products || products.length === 0) return [] as DbOfferWithDetails[];

  const productIds = products.map((p: any) => p.id);

  const { data, error } = await supabase
    .from('offers')
    .select('*, buyer:profiles!buyer_id(*), product:products!product_id(*)')
    .in('product_id', productIds)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as DbOfferWithDetails[];
}

export async function fetchPendingOfferCount(sellerId: string) {
  const { data: products, error: prodErr } = await supabase
    .from('products')
    .select('id')
    .eq('seller_id', sellerId);

  if (prodErr) throw prodErr;
  if (!products || products.length === 0) return 0;

  const productIds = products.map((p: any) => p.id);

  const { count, error } = await supabase
    .from('offers')
    .select('*', { count: 'exact', head: true })
    .in('product_id', productIds)
    .eq('status', 'pending');

  if (error) throw error;
  return count || 0;
}

export async function updateOfferStatus(offerId: string, status: 'accepted' | 'rejected') {
  const { data, error } = await supabase
    .from('offers')
    .update({ status })
    .eq('id', offerId)
    .select('*, buyer:profiles!buyer_id(*), product:products!product_id(*)')
    .single();

  if (error) throw error;

  // When accepted, mark the product as sold
  if (status === 'accepted' && data?.product_id) {
    await markProductSold(data.product_id);
  }

  return data as DbOfferWithDetails;
}

export async function markProductSold(productId: string) {
  const { error } = await supabase
    .from('products')
    .update({ is_sold: true })
    .eq('id', productId);
  if (error) throw error;
}

export async function fetchOrdersForBuyer(buyerId: string) {
  const { data, error } = await supabase
    .from('offers')
    .select('*, product:products!product_id(*, seller:profiles!seller_id(*)), buyer:profiles!buyer_id(*)')
    .eq('buyer_id', buyerId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as DbOfferWithDetails[];
}

// ─── Appointments ────────────────────────────────────────────────────
export async function fetchAppointments(userId: string) {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('user_id', userId)
    .order('appointment_date', { ascending: true });

  if (error) throw error;
  return (data || []) as DbAppointment[];
}

export async function createAppointment(appt: {
  user_id: string;
  title: string;
  doctor_name?: string;
  hospital?: string;
  appointment_type: string;
  appointment_date: string;
  notes?: string;
}) {
  const { data, error } = await supabase
    .from('appointments')
    .insert({
      user_id: appt.user_id,
      title: appt.title,
      doctor_name: appt.doctor_name || '',
      hospital: appt.hospital || '',
      appointment_type: appt.appointment_type,
      appointment_date: appt.appointment_date,
      notes: appt.notes || '',
    })
    .select()
    .single();

  if (error) throw error;
  return data as DbAppointment;
}

export async function updateAppointment(id: string, updates: Partial<DbAppointment>) {
  const { error } = await supabase
    .from('appointments')
    .update(updates)
    .eq('id', id);

  if (error) throw error;
}

export async function deleteAppointment(id: string) {
  const { error } = await supabase
    .from('appointments')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// ─── Vaccine Records ─────────────────────────────────────────────────
export async function fetchVaccineRecords(userId: string) {
  const { data, error } = await supabase
    .from('vaccine_records')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data || []) as DbVaccineRecord[];
}

export async function createVaccineRecord(rec: {
  user_id: string;
  vaccine_name: string;
  scheduled_age: string;
  status: string;
  given_date?: string | null;
  notes?: string;
}) {
  const { data, error } = await supabase
    .from('vaccine_records')
    .insert({
      user_id: rec.user_id,
      vaccine_name: rec.vaccine_name,
      scheduled_age: rec.scheduled_age,
      status: rec.status,
      given_date: rec.given_date || null,
      notes: rec.notes || '',
    })
    .select()
    .single();

  if (error) throw error;
  return data as DbVaccineRecord;
}

export async function updateVaccineRecord(id: string, updates: Partial<DbVaccineRecord>) {
  const { error } = await supabase
    .from('vaccine_records')
    .update(updates)
    .eq('id', id);

  if (error) throw error;
}

// ─── Health Logs ─────────────────────────────────────────────────────
export async function fetchHealthLogs(userId: string) {
  const { data, error } = await supabase
    .from('health_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false });

  if (error) throw error;
  return (data || []) as DbHealthLog[];
}

export async function createHealthLog(log: {
  user_id: string;
  log_date: string;
  mood?: string;
  energy?: string;
  symptoms?: string[];
  weight_kg?: number | null;
  bp_systolic?: number | null;
  bp_diastolic?: number | null;
  sleep_hours?: number | null;
  water_glasses?: number;
  notes?: string;
}) {
  const { data, error } = await supabase
    .from('health_logs')
    .insert({
      user_id: log.user_id,
      log_date: log.log_date,
      mood: log.mood || '',
      energy: log.energy || '',
      symptoms: log.symptoms || [],
      weight_kg: log.weight_kg ?? null,
      bp_systolic: log.bp_systolic ?? null,
      bp_diastolic: log.bp_diastolic ?? null,
      sleep_hours: log.sleep_hours ?? null,
      water_glasses: log.water_glasses || 0,
      notes: log.notes || '',
    })
    .select()
    .single();

  if (error) throw error;
  return data as DbHealthLog;
}

export async function updateHealthLog(id: string, updates: Partial<DbHealthLog>) {
  const { error } = await supabase
    .from('health_logs')
    .update(updates)
    .eq('id', id);

  if (error) throw error;
}

export async function deleteHealthLog(id: string) {
  const { error } = await supabase
    .from('health_logs')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// ─── Health Records ──────────────────────────────────────────────────
export async function fetchHealthRecords(userId: string) {
  const { data, error } = await supabase
    .from('health_records')
    .select('*')
    .eq('user_id', userId)
    .order('record_date', { ascending: false });

  if (error) throw error;
  return (data || []) as DbHealthRecord[];
}

export async function createHealthRecord(rec: {
  user_id: string;
  title: string;
  record_type?: string;
  record_date: string;
  doctor_name?: string;
  hospital?: string;
  file_url?: string;
  notes?: string;
}) {
  const { data, error } = await supabase
    .from('health_records')
    .insert({
      user_id: rec.user_id,
      title: rec.title,
      record_type: rec.record_type || 'report',
      record_date: rec.record_date,
      doctor_name: rec.doctor_name || '',
      hospital: rec.hospital || '',
      file_url: rec.file_url || '',
      notes: rec.notes || '',
    })
    .select()
    .single();

  if (error) throw error;
  return data as DbHealthRecord;
}

export async function updateHealthRecord(id: string, updates: Partial<DbHealthRecord>) {
  const { error } = await supabase
    .from('health_records')
    .update(updates)
    .eq('id', id);

  if (error) throw error;
}

export async function deleteHealthRecord(id: string) {
  const { error } = await supabase
    .from('health_records')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// ─── File Upload (Supabase Storage) ──────────────────────────────────
export async function uploadHealthFile(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() || 'bin';
  const filePath = `${userId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;

  const { error } = await supabase.storage
    .from('health-records')
    .upload(filePath, file, { cacheControl: '3600', upsert: false });

  if (error) throw error;

  const { data } = supabase.storage
    .from('health-records')
    .getPublicUrl(filePath);

  return data.publicUrl;
}

// ─── Admin Functions ─────────────────────────────────────────────────

/** Verify that the current user has admin role (server-side check) */
export async function verifyAdmin(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .single();
  if (error) return false;
  return data?.role === 'admin';
}

/** Fetch all users (admin only) */
export async function adminFetchAllUsers() {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as DbProfile[];
}

/** Fetch all products including sold (admin only) */
export async function adminFetchAllProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*, seller:profiles!seller_id(*)')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []) as DbProduct[];
}

/** Delete a product (admin) */
export async function adminDeleteProduct(productId: string) {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', productId);
  if (error) throw error;
}

/** Delete a user profile (admin) — cascades via FK */
export async function adminDeleteUser(userId: string) {
  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('id', userId);
  if (error) throw error;
}

/** Update a user's role (admin) */
export async function adminUpdateUserRole(userId: string, role: 'user' | 'admin') {
  const { error } = await supabase
    .from('profiles')
    .update({ role })
    .eq('id', userId);
  if (error) throw error;
}

/** Fetch aggregate stats (admin dashboard) */
export async function adminFetchStats() {
  const [
    usersRes, productsRes, activeRes, soldRes,
    offersRes, pendingOffersRes, acceptedOffersRes, rejectedOffersRes,
    conversationsRes, messagesRes
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_sold', false),
    supabase.from('products').select('*', { count: 'exact', head: true }).eq('is_sold', true),
    supabase.from('offers').select('*', { count: 'exact', head: true }),
    supabase.from('offers').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('offers').select('*', { count: 'exact', head: true }).eq('status', 'accepted'),
    supabase.from('offers').select('*', { count: 'exact', head: true }).eq('status', 'rejected'),
    supabase.from('conversations').select('*', { count: 'exact', head: true }),
    supabase.from('messages').select('*', { count: 'exact', head: true }),
  ]);

  return {
    totalUsers: usersRes.count || 0,
    totalProducts: productsRes.count || 0,
    activeListings: activeRes.count || 0,
    soldProducts: soldRes.count || 0,
    totalOffers: offersRes.count || 0,
    pendingOffers: pendingOffersRes.count || 0,
    acceptedOffers: acceptedOffersRes.count || 0,
    rejectedOffers: rejectedOffersRes.count || 0,
    totalConversations: conversationsRes.count || 0,
    totalMessages: messagesRes.count || 0,
  };
}

/** Fetch all offers with buyer/product/seller details (admin) */
export async function adminFetchAllOffers() {
  const { data, error } = await supabase
    .from('offers')
    .select('*, buyer:profiles!buyer_id(*), product:products!product_id(*, seller:profiles!seller_id(*))')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data || []) as DbOfferWithDetails[];
}

/** Fetch products with created_at for timeline chart data */
export async function adminFetchProductTimeline() {
  const { data, error } = await supabase
    .from('products')
    .select('created_at, is_sold, category')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

/** Fetch user signup timeline */
export async function adminFetchUserTimeline() {
  const { data, error } = await supabase
    .from('profiles')
    .select('created_at')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

/** Fetch offer timeline with statuses */
export async function adminFetchOfferTimeline() {
  const { data, error } = await supabase
    .from('offers')
    .select('created_at, status, amount')
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

/** Fetch category distribution for products */
export async function adminFetchCategoryDistribution() {
  const { data, error } = await supabase
    .from('products')
    .select('category, is_sold');
  if (error) throw error;
  return data || [];
}

/** Fetch recent activity (latest products, offers, users) */
export async function adminFetchRecentActivity() {
  const [recentProducts, recentOffers, recentUsers] = await Promise.all([
    supabase.from('products').select('*, seller:profiles!seller_id(name, avatar_url)').order('created_at', { ascending: false }).limit(5),
    supabase.from('offers').select('*, buyer:profiles!buyer_id(name, avatar_url), product:products!product_id(title)').order('created_at', { ascending: false }).limit(5),
    supabase.from('profiles').select('id, name, email, avatar_url, created_at').order('created_at', { ascending: false }).limit(5),
  ]);

  return {
    recentProducts: recentProducts.data || [],
    recentOffers: recentOffers.data || [],
    recentUsers: recentUsers.data || [],
  };
}
