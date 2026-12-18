import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  Package,
  Heart,
  Inbox,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  Pencil,
  ShieldCheck,
  Sparkles,
  Repeat,
  RotateCcw,
  Trash2,
  AlertCircle,
  LogOut,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import StatusBadge from '../components/common/StatusBadge';
import ProductCard from '../components/marketplace/ProductCard';
import EditProductModal from '../components/marketplace/EditProductModal';
import EmptyState from '../components/common/EmptyState';
import { getSmartRecommendations } from '../utils/smartMatching';

export default function DashboardPage() {
  const {
    currentUser,
    products,
    wishlistIds,
    requests,
    searchHistory,
    loadCurrentProfile,
    updateProfile,
    updateProduct,
    updateProductStatus,
    updateRequestStatus,
    toggleWishlist,
    resetDemoData,
    logout,
    showToast,
  } = useApp();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('incoming');
  const [statusFilter, setStatusFilter] = useState('All');
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [editingProduct, setEditingProduct] = useState(null);
  const [listingFeedback, setListingFeedback] = useState('');

  const [profileForm, setProfileForm] = useState(() => ({
    fullName: currentUser?.fullName || '',
    collegeName: currentUser?.collegeName || '',
    studentId: currentUser?.studentId || '',
    bio: currentUser?.bio || '',
    interestsText: (currentUser?.interests || []).join(', '),
  }));

  const myListings = useMemo(
    () => (currentUser ? products.filter((p) => p.sellerId === currentUser.id) : []),
    [products, currentUser]
  );

  const myWishlist = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  const incomingRequests = useMemo(
    () => (currentUser ? requests.filter((r) => r.sellerId === currentUser.id) : []),
    [requests, currentUser]
  );

  const sentRequests = useMemo(
    () => (currentUser ? requests.filter((r) => r.buyerId === currentUser.id) : []),
    [requests, currentUser]
  );

  const myRequestsAll = useMemo(
    () => [...incomingRequests, ...sentRequests],
    [incomingRequests, sentRequests]
  );

  const acceptedCount = myRequestsAll.filter((r) => r.status === 'Accepted').length;
  const pendingCount = myRequestsAll.filter((r) => r.status === 'Pending').length;
  const rejectedCount = myRequestsAll.filter((r) => r.status === 'Rejected').length;

  const smartMatches = useMemo(
    () =>
      getSmartRecommendations({
        products,
        currentUser,
        searchHistory,
        wishlistIds,
        limit: 4,
      }),
    [products, currentUser, searchHistory, wishlistIds]
  );

  if (!currentUser) {
    return (
      <div className="campus-container py-14">
        <EmptyState
          icon={User}
          title="Sign in to view your Student Dashboard"
          description="Manage your listings, saved wishlist, incoming purchase & exchange requests, and campus profile."
          action={
            <Link to="/login" className="btn-primary">
              Student Login
            </Link>
          }
        />
      </div>
    );
  }

  const startEditProfile = async () => {
    setProfileError('');
    setProfileSuccess('');
    setProfileForm({
      fullName: currentUser.fullName || '',
      collegeName: currentUser.collegeName || '',
      studentId: currentUser.studentId || '',
      bio: currentUser.bio || '',
      interestsText: (currentUser.interests || []).join(', '),
    });
    setEditingProfile(true);
    setProfileLoading(true);

    try {
      const latest = await loadCurrentProfile();
      if (latest) {
        setProfileForm({
          fullName: latest.fullName || '',
          collegeName: latest.collegeName || '',
          studentId: latest.studentId || '',
          bio: latest.bio || '',
          interestsText: (latest.interests || []).join(', '),
        });
      }
    } catch (err) {
      setProfileError(err.message || 'Unable to load profile from Supabase.');
    } finally {
      setProfileLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (!profileForm.fullName.trim() || !profileForm.collegeName.trim()) {
      setProfileError('Full Name and College Name are required.');
      return;
    }

    const interests = profileForm.interestsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    setProfileSaving(true);
    try {
      await updateProfile({
        fullName: profileForm.fullName.trim(),
        collegeName: profileForm.collegeName.trim(),
        studentId: profileForm.studentId.trim(),
        bio: profileForm.bio.trim(),
        interests,
      });
      setProfileSuccess('Profile updated and saved successfully.');
      setEditingProfile(false);
    } catch (err) {
      const msg = err.message || 'Failed to save profile to Supabase.';
      setProfileError(msg);
      showToast(msg, 'error');
    } finally {
      setProfileSaving(false);
    }
  };

  const displayedRequests = (
    activeTab === 'incoming' ? incomingRequests : sentRequests
  ).filter((r) => (statusFilter === 'All' ? true : r.status === statusFilter));

  return (
    <div className="campus-container py-10 space-y-8">
      {/* Top Profile Banner */}
      <div className="campus-card p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-navy text-xl font-extrabold text-white">
              {currentUser.fullName
                .split(' ')
                .map((n) => n[0])
                .join('')
                .slice(0, 2)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-navy">{currentUser.fullName}</h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-mint-50 px-2.5 py-0.5 text-xs font-bold text-mint-700">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {currentUser.isVerified ? 'College Email Verified' : 'Verification Pending'}
                </span>
              </div>
              <p className="mt-1 text-sm font-medium text-charcoal-muted">
                {currentUser.collegeName} • {currentUser.collegeEmail}
                {currentUser.studentId ? ` • ID: ${currentUser.studentId}` : ''}
              </p>
              <p className="mt-2 max-w-2xl text-sm text-charcoal-muted">{currentUser.bio}</p>

              {currentUser.interests?.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-navy mr-1">Smart Match Interests:</span>
                  {currentUser.interests.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-skyaccent-50 px-2.5 py-0.5 text-xs font-semibold text-skyaccent-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button type="button" onClick={startEditProfile} className="btn-outline">
              <Pencil className="h-4 w-4" />
              Edit Profile
            </button>
            <Link to="/upload" className="btn-accent">
              + New Listing
            </Link>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
              className="btn-outline text-rose-600 hover:border-rose-300 hover:bg-rose-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="btn-outline px-3 text-xs text-slate-500"
              title="Reset local demo data"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          </div>
        </div>

        {profileSuccess && !editingProfile && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-mint-200 bg-mint-50 px-4 py-3 text-xs font-medium text-mint-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {/* Inline Edit Profile Form */}
        {editingProfile && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2"
          >
            {profileLoading && (
              <div className="sm:col-span-2 rounded-xl border border-skyaccent-100 bg-skyaccent-50 px-4 py-2.5 text-xs font-medium text-navy">
                Loading your saved profile from Supabase...
              </div>
            )}

            {profileError && (
              <div className="sm:col-span-2 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-navy">Full Name</label>
              <input
                type="text"
                value={profileForm.fullName}
                disabled={profileLoading || profileSaving}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                }
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-navy">College Name</label>
              <input
                type="text"
                value={profileForm.collegeName}
                disabled={profileLoading || profileSaving}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, collegeName: e.target.value }))
                }
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-navy">Student ID</label>
              <input
                type="text"
                value={profileForm.studentId}
                disabled={profileLoading || profileSaving}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, studentId: e.target.value }))
                }
                className="input-field mt-1"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-navy">
                Interests / Subjects (comma separated)
              </label>
              <input
                type="text"
                value={profileForm.interestsText}
                disabled={profileLoading || profileSaving}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, interestsText: e.target.value }))
                }
                placeholder="Python, Java, Calculator, Notes"
                className="input-field mt-1"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-navy">Bio</label>
              <textarea
                rows={2}
                value={profileForm.bio}
                disabled={profileLoading || profileSaving}
                onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                className="input-field mt-1"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button
                type="button"
                disabled={profileSaving}
                onClick={() => {
                  setEditingProfile(false);
                  setProfileError('');
                }}
                className="btn-outline"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={profileLoading || profileSaving}
                className="btn-primary"
              >
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Summary Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="campus-card p-5">
          <Package className="h-5 w-5 text-skyaccent" />
          <p className="mt-2 text-2xl font-extrabold text-navy">{myListings.length}</p>
          <p className="text-xs font-medium text-charcoal-muted">My Listed Products</p>
        </div>
        <div className="campus-card p-5">
          <Heart className="h-5 w-5 text-rose-500" />
          <p className="mt-2 text-2xl font-extrabold text-navy">{myWishlist.length}</p>
          <p className="text-xs font-medium text-charcoal-muted">My Wishlist</p>
        </div>
        <div className="campus-card p-5">
          <Clock className="h-5 w-5 text-amber-500" />
          <p className="mt-2 text-2xl font-extrabold text-navy">{pendingCount}</p>
          <p className="text-xs font-medium text-charcoal-muted">Pending Requests</p>
        </div>
        <div className="campus-card p-5">
          <CheckCircle2 className="h-5 w-5 text-mint" />
          <p className="mt-2 text-2xl font-extrabold text-navy">{acceptedCount}</p>
          <p className="text-xs font-medium text-charcoal-muted">Accepted Requests</p>
        </div>
        <div className="campus-card p-5">
          <XCircle className="h-5 w-5 text-rose-500" />
          <p className="mt-2 text-2xl font-extrabold text-navy">{rejectedCount}</p>
          <p className="text-xs font-medium text-charcoal-muted">Rejected Requests</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'incoming', label: `Incoming Requests (${incomingRequests.length})`, icon: Inbox },
          { id: 'sent', label: `Sent Requests (${sentRequests.length})`, icon: Send },
          { id: 'listings', label: `My Listed Products (${myListings.length})`, icon: Package },
          { id: 'wishlist', label: `My Wishlist (${myWishlist.length})`, icon: Heart },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setStatusFilter('All');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${
                activeTab === tab.id
                  ? 'bg-navy text-white'
                  : 'bg-white text-charcoal-muted border border-slate-200 hover:text-navy'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {(activeTab === 'incoming' || activeTab === 'sent') && (
        <div className="space-y-4">
          {/* Status filter pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mr-1">
              Filter Status:
            </span>
            {['All', 'Pending', 'Accepted', 'Rejected', 'Completed'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  statusFilter === st
                    ? 'border-skyaccent bg-skyaccent text-white'
                    : 'border-slate-200 bg-white text-charcoal-muted hover:border-navy'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {displayedRequests.length === 0 ? (
            <EmptyState
              icon={activeTab === 'incoming' ? Inbox : Send}
              title={`No ${statusFilter === 'All' ? '' : statusFilter.toLowerCase()} ${
                activeTab === 'incoming' ? 'incoming' : 'sent'
              } requests`}
              description="Purchase and money-free exchange requests will appear here with real-time status tracking."
              action={
                <Link to="/marketplace" className="btn-primary">
                  Explore Marketplace
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {displayedRequests.map((req) => (
                <div
                  key={req.id}
                  className="campus-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={req.status} />
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          req.requestType === 'exchange'
                            ? 'bg-mint-50 text-mint-700'
                            : 'bg-navy-50 text-navy'
                        }`}
                      >
                        {req.requestType === 'exchange' && <Repeat className="h-3 w-3" />}
                        {req.requestType === 'exchange' ? 'Exchange Request' : 'Purchase Request'}
                      </span>
                    </div>

                    <Link
                      to={`/product/${req.productId}`}
                      className="block text-base font-bold text-navy hover:text-skyaccent-600"
                    >
                      {req.productTitle}
                    </Link>

                    {req.offeredItem && (
                      <p className="text-xs font-semibold text-mint-700">
                        Offered Swap Item: {req.offeredItem}
                      </p>
                    )}

                    {req.message && (
                      <p className="text-xs text-charcoal-muted">"{req.message}"</p>
                    )}

                    <p className="text-[11px] text-slate-400">
                      {activeTab === 'incoming'
                        ? `From: ${req.buyerName} (${req.buyerCollege})`
                        : `Seller: ${req.sellerName}`}{' '}
                      • {new Date(req.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  {/* Request Actions */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {activeTab === 'incoming' && req.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => updateRequestStatus(req.id, 'Accepted')}
                          className="btn-accent py-2 px-4 text-xs"
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRequestStatus(req.id, 'Rejected')}
                          className="btn-outline py-2 px-4 text-xs text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {req.status === 'Accepted' && (
                      <button
                        type="button"
                        onClick={() => updateRequestStatus(req.id, 'Completed')}
                        className="btn-secondary py-2 px-4 text-xs"
                      >
                        Mark Completed
                      </button>
                    )}

                    <Link
                      to={`/product/${req.productId}`}
                      className="btn-outline py-2 px-3 text-xs"
                    >
                      View Item
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'listings' && (
        <div className="space-y-4">
          {listingFeedback && (
            <div className="flex items-center gap-2 rounded-xl border border-mint-200 bg-mint-50 px-4 py-3 text-xs font-medium text-mint-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{listingFeedback}</span>
            </div>
          )}

          {myListings.length === 0 ? (
            <EmptyState
              icon={Package}
              title="You haven't listed any items yet"
              description="Post textbooks, calculators, lab coats, or notes to sell or exchange with campus peers."
              action={
                <Link to="/upload" className="btn-accent">
                  Create Your First Listing
                </Link>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myListings.map((item) => (
                <div key={item.id} className="campus-card overflow-hidden flex flex-col">
                  <div className="relative aspect-[4/3] bg-slate-100">
                    <img
                      src={item.images?.[0]}
                      alt={item.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-navy/90 px-2.5 py-0.5 text-[11px] font-bold uppercase text-white">
                      {item.status}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <Link
                      to={`/product/${item.id}`}
                      className="font-bold text-navy hover:text-skyaccent-600"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-1 text-sm font-extrabold text-navy">
                      {item.price === 0 && item.exchangeAvailable
                        ? 'Money-Free Swap'
                        : `₹${item.price}`}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                      {item.sellerId === currentUser.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setListingFeedback('');
                            setEditingProduct(item);
                          }}
                          className="btn-outline py-1.5 px-3 text-xs"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                      )}
                      {item.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => updateProductStatus(item.id, 'sold')}
                          className="btn-outline py-1.5 px-3 text-xs"
                        >
                          Mark Sold
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => updateProductStatus(item.id, 'removed')}
                        className="btn-outline py-1.5 px-3 text-xs text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div>
          {myWishlist.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="No saved items in your wishlist"
              description="Save items from the marketplace to quickly compare prices or swap proposals."
              action={
                <Link to="/marketplace" className="btn-primary">
                  Browse Marketplace
                </Link>
              }
            />
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {myWishlist.map((item) => (
                <div key={item.id} className="space-y-2">
                  <ProductCard product={item} />
                  <button
                    type="button"
                    onClick={() => toggleWishlist(item.id)}
                    className="w-full text-center text-xs font-semibold text-rose-600 hover:underline"
                  >
                    Remove from Wishlist
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Smart Product Matching Section */}
      {smartMatches.length > 0 && (
        <section className="rounded-3xl border border-skyaccent-100 bg-white p-6 shadow-soft">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-skyaccent-600" />
                <h2 className="text-lg font-extrabold text-navy">
                  Smart Exchange &amp; Product Matches
                </h2>
              </div>
              <p className="mt-0.5 text-xs text-charcoal-muted">
                Rule-based matches tailored to your interests ({currentUser.interests?.join(', ') || 'Campus'}) and active listings.
              </p>
            </div>
            <Link to="/marketplace" className="text-xs font-bold text-skyaccent-600 hover:underline">
              See all
            </Link>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {smartMatches.map(({ product, matchReason }) => (
              <ProductCard key={product.id} product={product} matchReason={matchReason} />
            ))}
          </div>
        </section>
      )}

      {editingProduct && (
        <EditProductModal
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSave={async (productId, formData) => {
            await updateProduct(productId, formData);
            setListingFeedback(`"${formData.title.trim()}" was updated.`);
          }}
        />
      )}
    </div>
  );
}
