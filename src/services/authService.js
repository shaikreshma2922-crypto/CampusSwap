import { supabase } from '../supabase';
import { isSupabaseConfigured } from '../lib/supabaseClient';

const ALLOWED_ACADEMIC_SUFFIXES = ['.edu', '.ac.in', '.edu.in', '.ac.uk', '.edu.au'];

/**
 * Checks whether an email uses a recognized academic/college domain.
 */
export function isCollegeEmail(email = '') {
  const normalized = email.trim().toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(normalized)) return false;
  return ALLOWED_ACADEMIC_SUFFIXES.some((suffix) => normalized.endsWith(suffix));
}

export function isValidEmail(email = '') {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Authentication service wired directly to `src/supabase.js`.
 */
export const authService = {
  isLiveBackend: () => isSupabaseConfigured,

  async registerStudent({ fullName, email, collegeEmail, collegeName = '', studentId = '', password }) {
    const targetEmail = (email || collegeEmail || '').trim().toLowerCase();

    if (!isSupabaseConfigured) {
      return {
        mode: 'demo',
        requiresEmailVerification: false,
        user: {
          id: `demo-${Date.now()}`,
          fullName: fullName.trim(),
          collegeEmail: targetEmail,
          collegeName: collegeName.trim(),
          studentId: studentId.trim(),
          role: 'student',
          isVerified: false,
          bio: '',
          interests: [],
        },
        message:
          'Demo mode active: account created in local session state.',
      };
    }

    const { data, error } = await supabase.auth.signUp({
      email: targetEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          college_name: collegeName.trim(),
          student_id: studentId.trim() || null,
          role: 'student',
        },
        emailRedirectTo: `${window.location.origin}/login`,
      },
    });

    if (error) throw error;
    return {
      mode: 'supabase',
      requiresEmailVerification: !data.session,
      user: data.user,
      session: data.session,
      message: data.session
        ? 'Account created! Redirecting to your profile...'
        : 'Verification email sent. Please verify your email and sign in.',
    };
  },

  async login({ email, password }) {
    if (!isSupabaseConfigured) {
      return { mode: 'demo', email, password };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw error;
    return { mode: 'supabase', user: data.user, session: data.session };
  },

  async sendPasswordReset(email) {
    if (!isSupabaseConfigured) {
      return {
        mode: 'demo',
        message:
          'Demo mode: password reset emails require an active Supabase Auth project.',
      };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/login`,
    });
    if (error) throw error;
    return {
      mode: 'supabase',
      message: 'Password reset instructions have been sent to your email.',
    };
  },

  async logout() {
    if (isSupabaseConfigured) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    }
    return { success: true };
  },

  async getSession() {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) throw error;
    return data.session;
  },
};
