import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle, ShieldAlert, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export default function LoginPage() {
  const { loginDemoUser, currentUser, isSupabaseConfigured } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState(() =>
    isSupabaseConfigured ? '' : 'aarav.sharma@nitcampus.ac.in'
  );
  const [password, setPassword] = useState(() =>
    isSupabaseConfigured ? '' : 'campus123'
  );
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentUser) {
      navigate(currentUser.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    }
  }, [currentUser, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await loginDemoUser({ email, password });
      navigate(user?.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickAdmin = async () => {
    setError('');
    try {
      await loginDemoUser({ quickRole: 'admin' });
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="campus-container py-12">
      <div className="mx-auto max-w-md">
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-navy">Login to CampusSwap</h1>
          <p className="mt-1.5 text-sm text-charcoal-muted">
            Sign in with your email and password to access your profile and listings.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="campus-card mt-7 space-y-5 p-6 sm:p-8">
          {!isSupabaseConfigured && (
            <div className="rounded-xl border border-skyaccent-100 bg-skyaccent-50 p-3.5 text-xs leading-relaxed text-navy">
              <strong>Demo Mode Active:</strong> Sample student &amp; admin accounts are
              available below. Live Supabase Auth activates automatically when env keys are set.
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs font-semibold text-skyaccent-600 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="input-field mt-1.5"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <LogIn className="h-4 w-4" />
            {submitting ? 'Signing In...' : 'Login'}
          </button>

          {!isSupabaseConfigured && (
            <div className="border-t border-slate-100 pt-4 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">
                Quick Demo Accounts
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('priya.nair@nitcampus.ac.in');
                    setPassword('campus123');
                  }}
                  className="btn-outline py-2 px-3 text-xs"
                >
                  <User className="h-3.5 w-3.5" />
                  Fill Priya (Student)
                </button>
                <button
                  type="button"
                  onClick={handleQuickAdmin}
                  className="btn-outline py-2 px-3 text-xs border-amber-300 text-amber-800 hover:bg-amber-50"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Admin Demo
                </button>
              </div>
            </div>
          )}

          <p className="text-center text-sm text-charcoal-muted">
            New to CampusSwap?{' '}
            <Link to="/signup" className="font-bold text-skyaccent-600 hover:underline">
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
