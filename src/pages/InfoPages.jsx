import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Repeat, Sparkles, Mail, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function AboutPage() {
  return (
    <div className="campus-container py-12">
      <div className="mx-auto max-w-3xl space-y-6">
        <span className="text-xs font-bold uppercase tracking-wider text-skyaccent-600">
          About CampusSwap
        </span>
        <h1 className="text-3xl font-extrabold text-navy sm:text-4xl">
          Built by Students to Make Campus Resources Affordable &amp; Circular
        </h1>
        <p className="text-base leading-relaxed text-charcoal-muted">
          Every semester, college students spend thousands on textbooks, lab coats,
          calculators, and drafting kits that end up unused after finals. CampusSwap
          creates a trusted, campus-only marketplace where verified students buy, sell,
          and exchange resources directly on campus.
        </p>

        <div className="grid gap-4 sm:grid-cols-3 pt-4">
          <div className="campus-card p-5">
            <Repeat className="h-6 w-6 text-mint" />
            <h2 className="mt-3 font-bold text-navy">Money-Free Swaps</h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Exchange textbooks or gear directly with zero cash involved.
            </p>
          </div>
          <div className="campus-card p-5">
            <ShieldCheck className="h-6 w-6 text-skyaccent" />
            <h2 className="mt-3 font-bold text-navy">College Verified</h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Academic email validation keeps trading inside trusted student communities.
            </p>
          </div>
          <div className="campus-card p-5">
            <Sparkles className="h-6 w-6 text-navy" />
            <h2 className="mt-3 font-bold text-navy">Smart Matching</h2>
            <p className="mt-1 text-xs text-charcoal-muted">
              Rule-based recommendations pair students with compatible swap offers.
            </p>
          </div>
        </div>

        <Link to="/marketplace" className="btn-primary mt-4">
          Explore the Marketplace
        </Link>
      </div>
    </div>
  );
}

export function ContactPage() {
  const { showToast } = useApp();
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      showToast('Please fill in all fields before submitting.', 'error');
      return;
    }
    setSent(true);
    showToast('Message recorded in demo session!');
  };

  return (
    <div className="campus-container py-12">
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-extrabold text-navy">Contact CampusSwap</h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          Questions about campus onboarding, moderation, or partnership? Reach out below.
        </p>

        <div className="campus-card mt-6 p-6 sm:p-8">
          {sent ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-mint" />
              <h2 className="mt-3 text-lg font-bold text-navy">Thanks for reaching out!</h2>
              <p className="mt-1 text-xs text-charcoal-muted">
                In production, this form connects to your campus support inbox.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-navy">Your Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy">College Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy">Message</label>
                <textarea
                  rows={4}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="input-field mt-1"
                />
              </div>
              <button type="submit" className="btn-primary w-full">
                <Mail className="h-4 w-4" />
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="campus-container py-12">
      <div className="campus-card mx-auto max-w-3xl space-y-4 p-8">
        <h1 className="text-3xl font-extrabold text-navy">Privacy Policy</h1>
        <p className="text-sm leading-relaxed text-charcoal-muted">
          CampusSwap collects only the academic profile information needed to verify
          campus eligibility (full name, college email, college name, and optional student ID).
        </p>
        <p className="text-sm leading-relaxed text-charcoal-muted">
          When connected to Supabase, Row Level Security (RLS) restricts private chat
          messages and purchase/exchange requests strictly to participating students.
          Never store or expose Supabase secret service keys in client-side code.
        </p>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="campus-container py-12">
      <div className="campus-card mx-auto max-w-3xl space-y-4 p-8">
        <h1 className="text-3xl font-extrabold text-navy">Terms of Use</h1>
        <p className="text-sm leading-relaxed text-charcoal-muted">
          CampusSwap is exclusively for educational resources and student-owned college
          essentials. Prohibited items, academic dishonesty materials (such as live exam
          keys), and misleading listings are subject to immediate removal by campus admins.
        </p>
        <p className="text-sm leading-relaxed text-charcoal-muted">
          Students are encouraged to meet in well-lit public campus areas such as the
          central library, academic blocks, or student activity centers when completing swaps.
        </p>
      </div>
    </div>
  );
}
