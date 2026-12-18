import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  MailCheck,
  AlertCircle,
  CheckCircle2,
  UserPlus,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { isCollegeEmail, isValidEmail } from '../../services/authService';

export default function RegisterPage() {
  const { registerStudent, currentUser, isSupabaseConfigured } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [verificationState, setVerificationState] = useState(null);

  useEffect(() => {
    if (currentUser && !verificationState) {
      navigate('/dashboard', { replace: true });
    }
  }, [currentUser, verificationState, navigate]);

  const emailIsAcademic = isCollegeEmail(form.email);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '', form: '' }));
  };

  const validate = () => {
    const next = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!isValidEmail(form.email)) {
      next.email = 'Please enter a valid email address.';
    }
    if (!form.password || form.password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const { result } = await registerStudent(form);
      if (result.requiresEmailVerification) {
        setVerificationState({
          email: form.email.trim().toLowerCase(),
          message: result.message,
        });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setErrors({ form: err.message || 'Failed to create account.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (verificationState) {
    return (
      <div className="campus-container py-14">
        <div className="campus-card mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-mint-50 text-mint">
            <MailCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-navy">
            Check Your Email
          </h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            Confirmation link sent to{' '}
            <strong className="text-navy">{verificationState.email}</strong>.
          </p>
          <div className="mt-4 rounded-xl border border-skyaccent-100 bg-skyaccent-50 p-4 text-left text-xs leading-relaxed text-navy">
            {verificationState.message}
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/login" className="btn-primary">
              Go to Login
            </Link>
            <Link to="/marketplace" className="btn-outline">
              Browse Marketplace
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="campus-container py-12">
      <div className="mx-auto max-w-md">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-50 px-3 py-1 text-xs font-bold text-mint-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            CampusSwap Account Signup
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-navy">
            Create Your Account
          </h1>
          <p className="mt-1.5 text-sm text-charcoal-muted">
            Sign up to buy, sell, and swap student resources on CampusSwap.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="campus-card mt-7 space-y-5 p-6 sm:p-8">
          {!isSupabaseConfigured && (
            <div className="rounded-xl border border-skyaccent-100 bg-skyaccent-50 px-4 py-3 text-xs text-navy">
              <strong>Demo Mode:</strong> Registration saves locally until Supabase environment keys are set.
            </div>
          )}

          {errors.form && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errors.form}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy">
              Full Name *
            </label>
            <input
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="e.g., Ananya Deshmukh"
              className="input-field mt-1.5"
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Email *
              </label>
              {emailIsAcademic && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-mint-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Academic Domain
                </span>
              )}
            </div>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com or you@college.ac.in"
              className="input-field mt-1.5"
            />
            {errors.email && (
              <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy">
              Password *
            </label>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Minimum 6 characters"
              className="input-field mt-1.5"
            />
            {errors.password && (
              <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating Account...' : 'Sign Up'}
          </button>

          <p className="text-center text-sm text-charcoal-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-skyaccent-600 hover:underline">
              Log in here
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
