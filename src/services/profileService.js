import { supabase } from '../supabase';
import { isSupabaseConfigured } from '../lib/supabaseClient';

/**
 * Maps a row from public.profiles into the UI user object shape.
 */
export function mapProfileRowToUser(row, authUser = null) {
  const meta = authUser?.user_metadata || {};
  return {
    id: row?.id || authUser?.id,
    fullName: row?.full_name ?? meta.full_name ?? '',
    collegeEmail: row?.college_email ?? row?.email ?? authUser?.email ?? '',
    collegeName: row?.college_name ?? meta.college_name ?? '',
    studentId: row?.student_id ?? meta.student_id ?? '',
    bio: row?.bio ?? '',
    interests: Array.isArray(row?.interests) ? row.interests : [],
    role: row?.role ?? meta.role ?? 'student',
    isVerified: Boolean(row?.is_verified ?? authUser?.email_confirmed_at),
    isSuspended: Boolean(row?.is_suspended ?? false),
    joinedAt: row?.created_at ? row.created_at.slice(0, 10) : '',
  };
}

export const profileService = {
  async getProfile(userId) {
    if (!isSupabaseConfigured || !userId) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) throw error;
    return data;
  },

  async updateProfile(userId, updates) {
    if (!isSupabaseConfigured) {
      return { mode: 'demo', data: { id: userId, ...updates } };
    }

    if (!userId) {
      throw new Error('Missing Supabase Auth user ID.');
    }

    const payload = {
      full_name: updates.fullName ?? '',
      college_name: updates.collegeName ?? '',
      student_id: updates.studentId || null,
      bio: updates.bio ?? '',
      interests: Array.isArray(updates.interests) ? updates.interests : [],
    };

    const { data: existing, error: lookupError } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle();

    if (lookupError) throw lookupError;

    if (existing) {
      const { data, error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', userId)
        .select('*')
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        throw new Error('Profile could not be updated or read back.');
      }
      return { mode: 'supabase', data };
    }

    // Upsert by Auth UUID so concurrent session checks never fail with duplicate key errors
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        [
          {
            id: userId,
            college_email: updates.collegeEmail || `${userId}@campusswap.local`,
            ...payload,
          },
        ],
        { onConflict: 'id' }
      )
      .select('*')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw new Error('Profile could not be saved or read back.');
    }
    return { mode: 'supabase', data };
  },
};
