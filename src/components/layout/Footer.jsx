import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, ShieldCheck } from 'lucide-react';
import Logo from '../common/Logo';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-navy text-slate-300">
      <div className="campus-container py-12">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo dark />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              CampusSwap helps verified college students save money and reduce waste by
              buying, selling, and exchanging textbooks, lab instruments, notes, and
              electronics right on campus.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-mint" />
                Campus-Only Verification Ready
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-skyaccent" />
                Safe On-Campus Meetups
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Marketplace
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/marketplace" className="hover:text-skyaccent transition-colors">
                  Browse All Items
                </Link>
              </li>
              <li>
                <Link to="/marketplace?exchange=true" className="hover:text-skyaccent transition-colors">
                  Money-Free Exchange
                </Link>
              </li>
              <li>
                <Link to="/upload" className="hover:text-skyaccent transition-colors">
                  List Your Item
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-skyaccent transition-colors">
                  Student Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              Platform &amp; Trust
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/about" className="hover:text-skyaccent transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-skyaccent transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-skyaccent transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-skyaccent transition-colors">
                  Terms
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} CampusSwap — Student Resource Exchange Platform.</p>
          <a
            href="mailto:support@campusswap.edu"
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
          >
            <Mail className="h-3.5 w-3.5 text-skyaccent" />
            support@campusswap.edu
          </a>
        </div>
      </div>
    </footer>
  );
}
