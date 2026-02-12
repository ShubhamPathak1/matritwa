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
  status: string;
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

// ─── Auth / Profiles ─────────────────────────────────────────────────
export async function registerUser(name: string, email: string, password: string, momSince?: number) {
  // Check if email exists
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('email', email.toLowerCase())
    .maybeSingle();

  if (existing) {
    throw new Error('An account with this email already exists');
  }

  const { data, error } = await supabase
    .from('profiles')
    .insert({
      name,
      email: email.toLowerCase(),
      password_hash: password, // In production, hash this server-side
      mom_since: momSince || new Date().getFullYear(),
      avatar_url: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=7BAE7F`,
    })
    .select()
    .single();

  if (error) throw error;
  return data as DbProfile;
}

export async function loginUser(email: string, password: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('email', email.toLowerCase())
    .eq('password_hash', password)
    .maybeSingle();

  if (error) throw error;
  if (!data) throw new Error('Invalid email or password');
  return data as DbProfile;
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
export async function createOffer(productId: string, buyerId: string, amount: number) {
  const { data, error } = await supabase
    .from('offers')
    .insert({ product_id: productId, buyer_id: buyerId, amount })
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
