import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';

export const wishlistService = {
  async fetchWishlist(userId) {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };
    const { data, error } = await supabase
      .from('wishlists')
      .select('product_id')
      .eq('user_id', userId);
    if (error) throw error;
    return { mode: 'supabase', data: data.map((row) => row.product_id) };
  },

  async addToWishlist(userId, productId) {
    if (!isSupabaseConfigured) return { mode: 'demo', productId };
    const { error } = await supabase
      .from('wishlists')
      .insert([{ user_id: userId, product_id: productId }]);
    if (error) throw error;
    return { mode: 'supabase', productId };
  },

  async removeFromWishlist(userId, productId) {
    if (!isSupabaseConfigured) return { mode: 'demo', productId };
    const { error } = await supabase
      .from('wishlists')
      .delete()
      .match({ user_id: userId, product_id: productId });
    if (error) throw error;
    return { mode: 'supabase', productId };
  },
};
