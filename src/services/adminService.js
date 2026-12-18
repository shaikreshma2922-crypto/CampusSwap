import { supabase } from '../supabase';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import { mapProfileRowToUser } from './profileService';
import { mapProductRow } from './productService';
import { mapRequestRow } from './requestService';

export const adminService = {
  async fetchUsers() {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return {
      mode: 'supabase',
      data: (data || []).map((row) => mapProfileRowToUser(row)),
    };
  },

  async fetchOverview() {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };

    const [profilesRes, productsRes, requestsRes, reportsRes] = await Promise.all([
      supabase.from('profiles').select('*').order('created_at', { ascending: false }),
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('requests').select('*').order('created_at', { ascending: false }),
      supabase.from('reports').select('*').order('created_at', { ascending: false }),
    ]);

    if (profilesRes.error) throw profilesRes.error;
    if (productsRes.error) throw productsRes.error;
    if (requestsRes.error) throw requestsRes.error;
    if (reportsRes.error) throw reportsRes.error;

    const profilesById = (profilesRes.data || []).reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});

    const mappedUsers = (profilesRes.data || []).map((row) => mapProfileRowToUser(row));
    const mappedProducts = (productsRes.data || []).map((row) =>
      mapProductRow(row, profilesById[row.seller_id] || null)
    );
    const productsById = mappedProducts.reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});

    const mappedRequests = (requestsRes.data || []).map((row) =>
      mapRequestRow(row, productsById, profilesById)
    );

    const mappedReports = (reportsRes.data || []).map((row) => ({
      id: row.id,
      productId: row.product_id,
      productTitle: productsById[row.product_id]?.title || 'Reported Listing',
      reporterName: profilesById[row.reporter_id]?.full_name || 'Student',
      reason: row.reason,
      details: row.details || '',
      status: row.status || 'Pending',
      createdAt: row.created_at,
    }));

    return {
      mode: 'supabase',
      data: {
        users: mappedUsers,
        products: mappedProducts,
        requests: mappedRequests,
        reports: mappedReports,
      },
    };
  },

  async createReport({ productId, reporterId, reason, details }) {
    if (!isSupabaseConfigured) return { mode: 'demo' };
    const { data, error } = await supabase
      .from('reports')
      .insert([
        {
          product_id: productId,
          reporter_id: reporterId,
          reason,
          details: details || '',
          status: 'Pending',
        },
      ])
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Report could not be submitted.');
    }
    return { mode: 'supabase', data };
  },

  async toggleVerifyUser(userId, nextVerified) {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_verified: nextVerified })
      .eq('id', userId)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Not authorized to update verification status, or user profile not found.');
    }
    return { mode: 'supabase', data: mapProfileRowToUser(data) };
  },

  async toggleSuspendUser(userId, nextSuspended) {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };
    const { data, error } = await supabase
      .from('profiles')
      .update({ is_suspended: nextSuspended })
      .eq('id', userId)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Not authorized to update account status, or user profile not found.');
    }
    return { mode: 'supabase', data: mapProfileRowToUser(data) };
  },

  async removeListing(productId) {
    if (!isSupabaseConfigured) return { mode: 'demo', productId };
    const { data, error } = await supabase
      .from('products')
      .update({ status: 'removed' })
      .eq('id', productId)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Not authorized to remove this listing, or listing not found.');
    }
    return { mode: 'supabase', productId };
  },

  async fetchReports() {
    if (!isSupabaseConfigured) return { mode: 'demo', data: null };

    const [reportsRes, profilesRes, productsRes] = await Promise.all([
      supabase.from('reports').select('*').order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, full_name'),
      supabase.from('products').select('id, title'),
    ]);

    if (reportsRes.error) throw reportsRes.error;
    if (profilesRes.error) throw profilesRes.error;
    if (productsRes.error) throw productsRes.error;

    const profilesById = (profilesRes.data || []).reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});
    const productsById = (productsRes.data || []).reduce((acc, p) => {
      acc[p.id] = p;
      return acc;
    }, {});

    const mappedReports = (reportsRes.data || []).map((row) => ({
      id: row.id,
      productId: row.product_id,
      productTitle: productsById[row.product_id]?.title || 'Reported Listing',
      reporterName: profilesById[row.reporter_id]?.full_name || 'Student',
      reason: row.reason,
      details: row.details || '',
      status: row.status || 'Pending',
      createdAt: row.created_at,
    }));

    return { mode: 'supabase', data: mappedReports };
  },

  async resolveReport(reportId, status = 'Resolved') {
    if (!isSupabaseConfigured) return { mode: 'demo', reportId, status };
    let { data, error } = await supabase
      .from('reports')
      .update({ status })
      .eq('id', reportId)
      .select('*')
      .maybeSingle();

    if (error?.code === '23514' && status !== status.toLowerCase()) {
      const retry = await supabase
        .from('reports')
        .update({ status: status.toLowerCase() })
        .eq('id', reportId)
        .select('*')
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }

    if (error) throw error;
    if (!data) {
      throw new Error('Not authorized to resolve this report, or report not found.');
    }
    return { mode: 'supabase', reportId, status: data.status || status, data };
  },
};
