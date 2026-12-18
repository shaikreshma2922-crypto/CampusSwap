import { supabase } from '../supabase';
import { isSupabaseConfigured } from '../lib/supabaseClient';

/**
 * Maps a row from public.products into the UI product object shape.
 */
export function mapProductRow(row, sellerProfile = null) {
  if (!row) return null;
  const seller = sellerProfile || row.seller || null;
  return {
    id: row.id,
    sellerId: row.seller_id,
    sellerName: seller?.full_name || 'Campus Student',
    collegeName: row.college_name || seller?.college_name || 'CampusSwap Member',
    location: row.location || 'Campus',
    title: row.title,
    category: row.category,
    description: row.description,
    price: Number(row.price) || 0,
    originalPrice: row.original_price != null ? Number(row.original_price) : null,
    condition: row.condition,
    images: Array.isArray(row.images) ? row.images : [],
    exchangeAvailable: Boolean(row.exchange_available),
    preferredExchange: row.preferred_exchange || '',
    status: row.status || 'active',
    featured: false,
    createdAt: row.created_at || new Date().toISOString(),
  };
}

/**
 * Fetches non-sensitive seller display info from public_profiles view (authenticated only).
 */
export async function fetchPublicProfilesMap(userIds = []) {
  const uniqueIds = [...new Set(userIds.filter(Boolean))];
  if (!isSupabaseConfigured || uniqueIds.length === 0) return {};

  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData?.session) return {};

  const { data, error } = await supabase
    .from('public_profiles')
    .select('id, full_name, college_name, avatar_url, is_verified')
    .in('id', uniqueIds);

  if (error || !data) return {};

  return data.reduce((acc, profile) => {
    acc[profile.id] = profile;
    return acc;
  }, {});
}

export const productService = {
  async fetchProducts() {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .neq('status', 'removed')
      .order('created_at', { ascending: false });

    if (error) throw error;

    const sellerMap = await fetchPublicProfilesMap(
      (data || []).map((row) => row.seller_id)
    );

    const mapped = (data || []).map((row) =>
      mapProductRow(row, sellerMap[row.seller_id] || null)
    );

    return { mode: 'supabase', data: mapped };
  },

  async createProduct(productPayload) {
    if (!isSupabaseConfigured) {
      return { mode: 'demo', data: productPayload };
    }

    const { data, error } = await supabase
      .from('products')
      .insert([
        {
          seller_id: productPayload.sellerId,
          title: productPayload.title,
          category: productPayload.category,
          description: productPayload.description,
          price: Number(productPayload.price) || 0,
          original_price: productPayload.originalPrice
            ? Number(productPayload.originalPrice)
            : null,
          condition: productPayload.condition,
          images: productPayload.images,
          exchange_available: productPayload.exchangeAvailable,
          preferred_exchange: productPayload.preferredExchange,
          location: productPayload.location,
          college_name: productPayload.collegeName,
        },
      ])
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Product listing could not be created or read back.');
    }
    return { mode: 'supabase', data };
  },

  async updateProduct(productId, updates, ownerId = null) {
    if (!isSupabaseConfigured) return { mode: 'demo', data: updates };
    let query = supabase
      .from('products')
      .update(updates)
      .eq('id', productId);

    if (ownerId) {
      query = query.eq('seller_id', ownerId);
    }

    const { data, error } = await query
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('You do not have permission to update this listing, or it no longer exists.');
    }
    return { mode: 'supabase', data };
  },

  async deleteProduct(productId) {
    if (!isSupabaseConfigured) return { mode: 'demo', id: productId };
    const { error } = await supabase
      .from('products')
      .update({ status: 'removed' })
      .eq('id', productId);

    if (error) throw error;
    return { mode: 'supabase', id: productId };
  },
};
