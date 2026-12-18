import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Package,
  ClipboardList,
  AlertTriangle,
  ShieldAlert,
  Trash2,
  CheckCircle2,
  Ban,
  ShieldCheck,
  Search,
  RefreshCw,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatusBadge from '../components/common/StatusBadge';
import EmptyState from '../components/common/EmptyState';

export default function AdminDashboardPage() {
  const {
    isSupabaseConfigured,
    currentUser,
    users,
    products,
    requests,
    reports,
    adminLoading,
    adminError,
    refreshAdminOverview,
    adminToggleVerifyUser,
    adminToggleSuspendUser,
    adminRemoveProduct,
    adminResolveReport,
    loginDemoUser,
  } = useApp();

  const [tab, setTab] = useState('users');
  const [userSearch, setUserSearch] = useState('');
  const [busyUserId, setBusyUserId] = useState(null);
  const [busyReportId, setBusyReportId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  const isAuthorizedAdmin = Boolean(
    currentUser && currentUser.role === 'admin' && !currentUser.isSuspended
  );

  useEffect(() => {
    if (isSupabaseConfigured && isAuthorizedAdmin) {
      refreshAdminOverview().catch(() => {});
    }
  }, [isSupabaseConfigured, isAuthorizedAdmin, refreshAdminOverview]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      `${u.fullName} ${u.collegeEmail} ${u.collegeName} ${u.role}`
        .toLowerCase()
        .includes(q)
    );
  }, [users, userSearch]);

  // Strict admin authorization gate
  if (!isAuthorizedAdmin) {
    return (
      <div className="campus-container py-16">
        <div className="campus-card mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-navy">
            Admin Access Restricted
          </h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            This moderation dashboard is restricted to authorized CampusSwap admin accounts.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/login" className="btn-primary">
              Sign In as Admin
            </Link>
            {!isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => loginDemoUser({ quickRole: 'admin' })}
                className="btn-outline"
              >
                Switch to Demo Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const studentCount = users.filter((u) => u.role === 'student').length;
  const pendingReportsCount = reports.filter(
    (r) => (r.status || '').toLowerCase() === 'pending'
  ).length;

  const handleToggleVerify = async (userId) => {
    setActionError('');
    setBusyUserId(userId);
    try {
      await adminToggleVerifyUser(userId);
    } catch (err) {
      setActionError(err?.message || 'Failed to update verification status.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleSuspend = async (userId) => {
    setActionError('');
    setActionSuccess('');
    setBusyUserId(userId);
    try {
      await adminToggleSuspendUser(userId);
    } catch (err) {
      setActionError(err?.message || 'Failed to update account status.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleResolveReport = async (reportId, status = 'Resolved') => {
    setActionError('');
    setActionSuccess('');
    setBusyReportId(reportId);
    try {
      const updatedStatus = await adminResolveReport(reportId, status);
      setActionSuccess(
        updatedStatus?.toLowerCase() === 'dismissed'
          ? 'Report dismissed without removing the listing.'
          : 'Report marked as resolved without removing the listing.'
      );
    } catch (err) {
      setActionError(err?.message || 'Failed to resolve report.');
    } finally {
      setBusyReportId(null);
    }
  };

  const combinedError = actionError || adminError;

  return (
    <div className="campus-container py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            <ShieldAlert className="h-3.5 w-3.5" />
            Authorized Admin Console
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-navy">
            CampusSwap Moderation &amp; Admin
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isSupabaseConfigured && (
            <button
              type="button"
              disabled={adminLoading}
              onClick={() => {
                setActionError('');
                refreshAdminOverview().catch(() => {});
              }}
              className="btn-outline"
            >
              <RefreshCw className={`h-4 w-4 ${adminLoading ? 'animate-spin' : ''}`} />
              {adminLoading ? 'Refreshing...' : 'Refresh Data'}
            </button>
          )}
          <Link to="/marketplace" className="btn-outline">
            View Live Marketplace
          </Link>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="campus-card p-5">
          <Users className="h-5 w-5 text-skyaccent" />
          <p className="mt-2 text-3xl font-extrabold text-navy">{studentCount}</p>
          <p className="text-xs font-medium text-charcoal-muted">Total Registered Students</p>
        </div>
        <div className="campus-card p-5">
          <Package className="h-5 w-5 text-mint" />
          <p className="mt-2 text-3xl font-extrabold text-navy">{products.length}</p>
          <p className="text-xs font-medium text-charcoal-muted">Total Listed Products</p>
        </div>
        <div className="campus-card p-5">
          <ClipboardList className="h-5 w-5 text-navy" />
          <p className="mt-2 text-3xl font-extrabold text-navy">{requests.length}</p>
          <p className="text-xs font-medium text-charcoal-muted">Total Requests</p>
        </div>
        <div className="campus-card p-5">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <p className="mt-2 text-3xl font-extrabold text-navy">{pendingReportsCount}</p>
          <p className="text-xs font-medium text-charcoal-muted">Pending Reports</p>
        </div>
      </div>

      {actionSuccess && !combinedError && (
        <div className="flex items-center gap-2 rounded-2xl border border-mint-200 bg-mint-50 px-5 py-3.5 text-sm font-medium text-mint-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {combinedError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-3.5 text-sm text-rose-700">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{combinedError}</span>
          </div>
          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => {
                setActionError('');
                refreshAdminOverview().catch(() => {});
              }}
              className="rounded-lg bg-white px-3 py-1 text-xs font-bold text-rose-700 border border-rose-200 hover:bg-rose-100"
            >
              Retry
            </button>
          )}
        </div>
      )}

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'users', label: `Manage Users (${users.length})` },
          { id: 'reports', label: `Reported Products (${reports.length})` },
          { id: 'listings', label: `Manage Listings (${products.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
              tab === item.id
                ? 'bg-navy text-white'
                : 'border border-slate-200 bg-white text-charcoal-muted hover:text-navy'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Manage Users Tab */}
      {tab === 'users' && (
        <div className="space-y-4">
          <div className="campus-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by full name, email, or college..."
                className="input-field pl-10 py-2 text-sm"
              />
            </div>
            <p className="text-xs font-medium text-charcoal-muted">
              Showing <strong className="text-navy">{filteredUsers.length}</strong> of{' '}
              <strong className="text-navy">{users.length}</strong> profiles
            </p>
          </div>

          {adminLoading && users.length === 0 ? (
            <div className="campus-card flex items-center justify-center gap-3 py-14 text-sm font-semibold text-charcoal-muted">
              <Loader2 className="h-5 w-5 animate-spin text-skyaccent" />
              Loading registered student profiles...
            </div>
          ) : filteredUsers.length === 0 ? (
            <EmptyState
              icon={Users}
              title={users.length === 0 ? 'No student profiles found' : 'No matching users'}
              description={
                users.length === 0
                  ? 'Registered student profiles from Supabase will appear here once accounts exist.'
                  : 'Try clearing or adjusting your search query.'
              }
              action={
                userSearch ? (
                  <button
                    type="button"
                    onClick={() => setUserSearch('')}
                    className="btn-outline"
                  >
                    Clear Search
                  </button>
                ) : null
              }
            />
          ) : (
            <div className="campus-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3.5">Full Name</th>
                      <th className="px-5 py-3.5">Email</th>
                      <th className="px-5 py-3.5">College Name</th>
                      <th className="px-5 py-3.5">Verification Status</th>
                      <th className="px-5 py-3.5">Account Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => {
                      const isRowBusy = busyUserId === u.id;
                      return (
                        <tr key={u.id} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5">
                            <p className="font-bold text-navy">
                              {u.fullName || 'Unnamed Student'}
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                              <span className="uppercase font-bold text-slate-500">
                                {u.role}
                              </span>
                              {u.studentId && <span>• ID: {u.studentId}</span>}
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-charcoal-muted">
                            {u.collegeEmail || '—'}
                          </td>
                          <td className="px-5 py-3.5 text-xs font-semibold text-navy">
                            {u.collegeName || 'Not specified'}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                u.isVerified
                                  ? 'bg-mint-50 text-mint-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              <ShieldCheck className="h-3 w-3" />
                              {u.isVerified ? 'Verified' : 'Unverified'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                u.isSuspended
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-skyaccent-50 text-navy'
                              }`}
                            >
                              {u.isSuspended ? 'Suspended' : 'Active'}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {u.role !== 'admin' ? (
                              <div className="inline-flex flex-wrap justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => handleToggleVerify(u.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-navy hover:bg-slate-100 disabled:opacity-50"
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5 text-mint" />
                                  {u.isVerified ? 'Unverify' : 'Verify'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => handleToggleSuspend(u.id)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                >
                                  <Ban className="h-3.5 w-3.5" />
                                  {u.isSuspended ? 'Unsuspend' : 'Suspend'}
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-slate-400">
                                Admin Protected
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Reports Tab */}
      {tab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No reported products"
              description="Student reports on suspicious or inappropriate listings will appear here."
            />
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="campus-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={rep.status} />
                    <span className="text-xs font-bold text-rose-600">{rep.reason}</span>
                  </div>
                  <p className="mt-1 text-base font-bold text-navy">{rep.productTitle}</p>
                  <p className="mt-0.5 text-xs text-charcoal-muted">{rep.details}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    Reported by {rep.reporterName} •{' '}
                    {new Date(rep.createdAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  <Link
                    to={`/product/${rep.productId}`}
                    className="btn-outline py-1.5 px-3 text-xs"
                  >
                    Inspect
                  </Link>
                  {(rep.status || '').toLowerCase() === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={busyReportId === rep.id}
                        onClick={() => handleResolveReport(rep.id, 'Resolved')}
                        className="btn-accent py-1.5 px-3 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {busyReportId === rep.id ? 'Updating...' : 'Resolve Report'}
                      </button>
                      <button
                        type="button"
                        disabled={busyReportId === rep.id}
                        onClick={() => handleResolveReport(rep.id, 'Dismissed')}
                        className="btn-outline py-1.5 px-3 text-xs"
                      >
                        Dismiss
                      </button>
                      <button
                        type="button"
                        disabled={busyReportId === rep.id}
                        onClick={() => adminRemoveProduct(rep.productId)}
                        className="btn-primary bg-rose-600 hover:bg-rose-700 py-1.5 px-3 text-xs"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove Listing
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Manage Listings Tab */}
      {tab === 'listings' && (
        products.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No listings found"
            description="Products listed by students will appear here for moderation."
          />
        ) : (
          <div className="campus-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Product</th>
                    <th className="px-5 py-3.5">Seller</th>
                    <th className="px-5 py-3.5">Campus</th>
                    <th className="px-5 py-3.5">Price</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-bold text-navy">
                        <Link to={`/product/${prod.id}`} className="hover:text-skyaccent-600">
                          {prod.title}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-charcoal-muted">{prod.sellerName}</td>
                      <td className="px-5 py-3.5 text-charcoal-muted">{prod.collegeName}</td>
                      <td className="px-5 py-3.5 font-semibold text-navy">
                        {prod.price === 0 ? 'Swap Only' : `₹${prod.price}`}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => adminRemoveProduct(prod.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  );
}
