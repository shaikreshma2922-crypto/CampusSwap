import { supabase } from '../supabase';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { fetchPublicProfilesMap } from './productService';

export function mapRequestRow(row, productsById = {}, profilesById = {}) {
  if (!row) return null;
  const product = productsById[row.product_id];
  const buyer = profilesById[row.buyer_id];
  const seller = profilesById[row.seller_id];

  return {
    id: row.id,
    productId: row.product_id,
    productTitle: product?.title || row.product_title || 'Campus Listing',
    buyerId: row.buyer_id,
    buyerName: buyer?.full_name || 'Student Buyer',
    buyerCollege: buyer?.college_name || 'CampusSwap Member',
    sellerId: row.seller_id,
    sellerName: seller?.full_name || product?.sellerName || 'Student Seller',
    requestType: row.request_type,
    offeredItem: row.offered_item || '',
    message: row.message || '',
    status: row.status || 'Pending',
    createdAt: row.created_at || new Date().toISOString(),
  };
}

export const requestService = {
  async fetchRequests(userId, productsList = []) {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };
    if (!userId) return { mode: 'supabase', data: [] };

    const { data, error } = await supabase
      .from('requests')
      .select('*')
      .or(`buyer_id.eq.${userId},seller_id.eq.${userId}`)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const rows = data || [];
    const profilesById = await fetchPublicProfilesMap(
      rows.flatMap((r) => [r.buyer_id, r.seller_id])
    );

    const productsById = productsList.reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});

    // Fetch titles for any referenced products not yet in local productsList
    const missingProductIds = [
      ...new Set(rows.map((r) => r.product_id).filter((id) => id && !productsById[id])),
    ];
    if (missingProductIds.length > 0) {
      const { data: extraProducts } = await supabase
        .from('products')
        .select('id, title')
        .in('id', missingProductIds);
      (extraProducts || []).forEach((p) => {
        productsById[p.id] = p;
      });
    }

    const mapped = rows.map((row) => mapRequestRow(row, productsById, profilesById));
    return { mode: 'supabase', data: mapped };
  },

  async createRequest(requestPayload) {
    if (!isSupabaseConfigured) return { mode: 'demo', data: requestPayload };

    const { data, error } = await supabase
      .from('requests')
      .insert([
        {
          product_id: requestPayload.productId,
          buyer_id: requestPayload.buyerId,
          seller_id: requestPayload.sellerId,
          request_type: requestPayload.requestType,
          offered_item: requestPayload.offeredItem || null,
          message: requestPayload.message || '',
          status: 'Pending',
        },
      ])
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Request could not be created or retrieved.');
    }
    return { mode: 'supabase', data };
  },

  async updateRequestStatus(requestId, status) {
    if (!isSupabaseConfigured) return { mode: 'demo', id: requestId, status };

    const { data, error } = await supabase
      .from('requests')
      .update({ status })
      .eq('id', requestId)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('You do not have permission to update this request, or it no longer exists.');
    }
    return { mode: 'supabase', data };
  },
};
