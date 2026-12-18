import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, CheckCircle2, ArrowLeft, AlertCircle } from 'lucide-react';
import { authService, isCollegeEmail } from '../../services/authService';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');

    if (!isCollegeEmail(email)) {
      setError('Enter a valid college email address (.edu, .ac.in, .edu.in).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.sendPasswordReset(email);
      setStatusMessage(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="campus-container py-12">
      <div className="mx-auto max-w-md">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal-muted hover:text-navy"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Login
        </Link>

        <div className="campus-card mt-4 p-6 sm:p-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy">
            <KeyRound className="h-6 w-6 text-skyaccent" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-navy">Reset Password</h1>
          <p className="mt-1.5 text-sm text-charcoal-muted">
            Enter your registered college email to receive a password reset link.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {statusMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-mint-200 bg-mint-50 px-4 py-3 text-xs text-mint-700">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{statusMessage}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                College Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.ac.in"
                className="input-field mt-1.5"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
              {submitting ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
