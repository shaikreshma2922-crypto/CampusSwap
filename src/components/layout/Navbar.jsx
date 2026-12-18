import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Heart,
  MessageSquare,
  PlusCircle,
  LayoutDashboard,
  ShieldAlert,
  LogOut,
  LogIn,
  Menu,
  X,
  Database,
} from 'lucide-react';
import Logo from '../common/Logo';
import { useApp } from '../../context/AppContext';

export default function Navbar() {
  const { currentUser, wishlistIds, requests, isSupabaseConfigured, logout } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const pendingIncoming = currentUser
    ? requests.filter((r) => r.sellerId === currentUser.id && r.status === 'Pending').length
    : 0;

  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
      isActive
        ? 'bg-navy-50 text-navy'
        : 'text-charcoal-muted hover:bg-slate-100 hover:text-navy'
    }`;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {/* Honest backend readiness indicator bar */}
      <div className="border-b border-slate-100 bg-navy px-4 py-1.5 text-center text-xs text-slate-200">
        <div className="campus-container flex flex-wrap items-center justify-center gap-2">
          <Database className="h-3.5 w-3.5 text-skyaccent" />
          {isSupabaseConfigured ? (
            <span>
              Connected to <strong className="text-white">Supabase Backend</strong> (Auth, DB & Realtime active).
            </span>
          ) : (
            <span>
              <strong className="text-white">Interactive Demo Mode:</strong> Local sample data active — connect{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-skyaccent-100">
                VITE_SUPABASE_URL
              </code>{' '}
              &amp;{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-[11px] text-skyaccent-100">
                VITE_SUPABASE_ANON_KEY
              </code>{' '}
              for live auth &amp; realtime sync.
            </span>
          )}
        </div>
      </div>

      <div className="campus-container flex h-16 items-center justify-between gap-4">
        <Link to="/" className="shrink-0" onClick={() => setMobileOpen(false)}>
          <Logo />
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1 lg:flex">
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
          <NavLink to="/marketplace" className={navLinkClass}>
            Marketplace
          </NavLink>
          <NavLink to="/upload" className={navLinkClass}>
            List Item
          </NavLink>
          <NavLink to="/chat" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <MessageSquare className="h-4 w-4" />
              Chat
            </span>
          </NavLink>
          <NavLink to="/wishlist" className={navLinkClass}>
            <span className="inline-flex items-center gap-1.5">
              <Heart className="h-4 w-4" />
              Wishlist
              {wishlistIds.length > 0 && (
                <span className="rounded-full bg-skyaccent-100 px-1.5 py-0.5 text-[11px] font-bold text-navy">
                  {wishlistIds.length}
                </span>
              )}
            </span>
          </NavLink>
          {currentUser && (
            <NavLink to="/dashboard" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5">
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
                {pendingIncoming > 0 && (
                  <span className="rounded-full bg-mint-100 px-1.5 py-0.5 text-[11px] font-bold text-mint-700">
                    {pendingIncoming}
                  </span>
                )}
              </span>
            </NavLink>
          )}
          {currentUser?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              <span className="inline-flex items-center gap-1.5 text-amber-700">
                <ShieldAlert className="h-4 w-4" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <Link to="/upload" className="btn-accent py-2 px-4 text-xs sm:text-sm">
            <PlusCircle className="h-4 w-4" />
            Sell / Swap
          </Link>

          {currentUser ? (
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
              <Link to="/dashboard" className="text-left">
                <p className="text-xs font-bold text-navy leading-tight">
                  {currentUser.fullName}
                </p>
                <p className="text-[11px] text-slate-500 leading-tight">
                  {currentUser.role === 'admin' ? 'Admin Account' : currentUser.collegeName}
                </p>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="h-3.5 w-3.5" />
                Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className="btn-outline py-2 px-4">
                <LogIn className="h-4 w-4" />
                Login
              </Link>
              <Link to="/register" className="btn-primary py-2 px-4">
                Join Campus
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-xl border border-slate-200 p-2 text-navy lg:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink to="/" className={navLinkClass} onClick={() => setMobileOpen(false)} end>
              Home
            </NavLink>
            <NavLink to="/marketplace" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Marketplace
            </NavLink>
            <NavLink to="/upload" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              List Your Item
            </NavLink>
            <NavLink to="/chat" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Student Chat
            </NavLink>
            <NavLink to="/wishlist" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              Wishlist ({wishlistIds.length})
            </NavLink>
            {currentUser && (
              <NavLink to="/dashboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Student Dashboard
              </NavLink>
            )}
            {currentUser?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
                Admin Dashboard
              </NavLink>
            )}
          </div>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {currentUser ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-navy">{currentUser.fullName}</p>
                  <p className="text-xs text-slate-500">{currentUser.collegeEmail}</p>
                </div>
                <button type="button" onClick={handleLogout} className="btn-outline py-2 px-3 text-xs">
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" className="btn-outline" onClick={() => setMobileOpen(false)}>
                  Login
                </Link>
                <Link to="/register" className="btn-primary" onClick={() => setMobileOpen(false)}>
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
