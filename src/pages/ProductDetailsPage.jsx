import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  MapPin,
  MessageSquare,
  Repeat,
  ShieldCheck,
  ShoppingBag,
  Flag,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ProductCard from '../components/marketplace/ProductCard';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    products,
    currentUser,
    wishlistIds,
    toggleWishlist,
    createRequest,
    startOrOpenConversation,
    reportProduct,
    showToast,
  } = useApp();

  const product = products.find((p) => p.id === id);

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [modalMode, setModalMode] = useState(null); // 'purchase' | 'exchange' | 'report' | null
  const [requestNote, setRequestNote] = useState('');
  const [selectedSwapId, setSelectedSwapId] = useState('');
  const [customSwapItem, setCustomSwapItem] = useState('');
  const [reportReason, setReportReason] = useState('Inappropriate or misleading content');

  const myActiveListings = useMemo(
    () =>
      products.filter(
        (p) => p.sellerId === currentUser?.id && p.status === 'active' && p.id !== id
      ),
    [products, currentUser, id]
  );

  const relatedProducts = useMemo(() => {
    if (!product) return [];
    return products
      .filter((p) => p.id !== product.id && p.category === product.category)
      .slice(0, 3);
  }, [products, product]);

  if (!product) {
    return (
      <div className="campus-container py-16 text-center">
        <h1 className="text-2xl font-extrabold text-navy">Listing Not Found</h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          This item may have been sold, swapped, or removed.
        </p>
        <Link to="/marketplace" className="btn-primary mt-6">
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const isSaved = wishlistIds.includes(product.id);
  const isOwner = currentUser?.id === product.sellerId;
  const images = product.images?.length ? product.images : [];

  const handleContactSeller = async () => {
    if (!currentUser) {
      showToast('Please sign in to chat with the seller.', 'error');
      navigate('/login');
      return;
    }
    const convId = await startOrOpenConversation(product);
    if (convId) {
      navigate(`/chat?conversation=${convId}`);
    }
  };

  const handlePurchaseSubmit = async (e) => {
    e.preventDefault();
    try {
      await createRequest({
        product,
        requestType: 'purchase',
        message:
          requestNote.trim() ||
          `Hi ${product.sellerName}, I would like to buy "${product.title}".`,
      });
      setModalMode(null);
      setRequestNote('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleExchangeSubmit = async (e) => {
    e.preventDefault();
    const chosenListing = myActiveListings.find((item) => item.id === selectedSwapId);
    const offeredItem = chosenListing ? chosenListing.title : customSwapItem.trim();

    if (!offeredItem) {
      showToast('Please select one of your items or describe what you are offering.', 'error');
      return;
    }

    try {
      await createRequest({
        product,
        requestType: 'exchange',
        offeredItem,
        message:
          requestNote.trim() ||
          `Offering a money-free swap: "${offeredItem}" for "${product.title}".`,
      });
      setModalMode(null);
      setRequestNote('');
      setSelectedSwapId('');
      setCustomSwapItem('');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    await reportProduct(product, reportReason, requestNote);
    setModalMode(null);
    setRequestNote('');
  };

  return (
    <div className="campus-container py-10">
      <Link
        to="/marketplace"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-charcoal-muted hover:text-navy"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Marketplace
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        {/* Image Gallery */}
        <div className="lg:col-span-7">
          <div className="campus-card overflow-hidden p-3">
            <div className="aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
              <img
                src={images[activeImageIdx] || images[0]}
                alt={product.title}
                className="h-full w-full object-cover"
              />
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`overflow-hidden rounded-xl border-2 transition-all ${
                      activeImageIdx === idx
                        ? 'border-skyaccent ring-2 ring-skyaccent/20'
                        : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.title} view ${idx + 1}`}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Product Info & Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="campus-card p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-skyaccent-50 px-3 py-1 text-xs font-bold text-skyaccent-600">
                {product.category}
              </span>
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-navy">
                Condition: {product.condition}
              </span>
              {product.exchangeAvailable && (
                <span className="inline-flex items-center gap-1 rounded-full bg-mint-50 px-3 py-1 text-xs font-bold text-mint-700">
                  <Repeat className="h-3.5 w-3.5" />
                  Exchange Open
                </span>
              )}
            </div>

            <h1 className="mt-4 text-2xl font-extrabold text-navy sm:text-3xl">
              {product.title}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              {product.price === 0 && product.exchangeAvailable ? (
                <span className="text-2xl font-extrabold text-mint">
                  Money-Free Exchange
                </span>
              ) : (
                <>
                  <span className="text-3xl font-extrabold text-navy">
                    ₹{product.price}
                  </span>
                  {product.originalPrice && (
                    <span className="text-sm text-slate-400 line-through">
                      Original ₹{product.originalPrice}
                    </span>
                  )}
                </>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-charcoal-muted">
              {product.description}
            </p>

            {product.exchangeAvailable && (
              <div className="mt-5 rounded-2xl border border-mint-100 bg-mint-50/70 p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-mint-700">
                  <Repeat className="h-3.5 w-3.5" />
                  Preferred Exchange Items
                </p>
                <p className="mt-1 text-sm font-medium text-navy">
                  {product.preferredExchange || 'Open to relevant student textbook or gear swaps'}
                </p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-6 space-y-3">
              {!isOwner ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUser) {
                          showToast('Please sign in to send a purchase request.', 'error');
                          navigate('/login');
                          return;
                        }
                        setModalMode('purchase');
                      }}
                      className="btn-primary w-full py-3"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Send Purchase Request
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (!currentUser) {
                          showToast('Please sign in to propose an exchange.', 'error');
                          navigate('/login');
                          return;
                        }
                        setModalMode('exchange');
                      }}
                      className="btn-accent w-full py-3"
                    >
                      <Repeat className="h-4 w-4" />
                      Propose Exchange
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={handleContactSeller}
                      className="btn-secondary w-full py-2.5"
                    >
                      <MessageSquare className="h-4 w-4" />
                      Contact Seller
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className={`btn-outline w-full py-2.5 ${
                        isSaved ? 'border-rose-300 bg-rose-50 text-rose-600' : ''
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                      {isSaved ? 'Saved in Wishlist' : 'Add to Wishlist'}
                    </button>
                  </div>
                </>
              ) : (
                <div className="rounded-xl bg-navy-50 p-4 text-sm font-medium text-navy">
                  This is your active listing. Manage it anytime from your{' '}
                  <Link to="/dashboard" className="font-bold underline">
                    Student Dashboard
                  </Link>
                  .
                </div>
              )}
            </div>
          </div>

          {/* Seller Card */}
          <div className="campus-card p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Campus Seller
                </p>
                <h2 className="mt-1 text-lg font-bold text-navy">{product.sellerName}</h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-charcoal-muted">
                  <ShieldCheck className="h-4 w-4 text-mint" />
                  {product.collegeName}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-skyaccent" />
                  Pickup: {product.location}
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-mint-50 px-2.5 py-1 text-xs font-semibold text-mint-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Campus Verified
              </span>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setModalMode('report')}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 hover:text-rose-600"
              >
                <Flag className="h-3.5 w-3.5" />
                Report listing
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Similar Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-extrabold text-navy">
            More in {product.category}
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Action Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm">
          <div className="campus-card w-full max-w-md p-6 shadow-elevated">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-navy">
                {modalMode === 'purchase' && 'Send Purchase Request'}
                {modalMode === 'exchange' && 'Propose Money-Free Exchange'}
                {modalMode === 'report' && 'Report Listing'}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {modalMode === 'purchase' && (
              <form onSubmit={handlePurchaseSubmit} className="mt-4 space-y-4">
                <p className="text-sm text-charcoal-muted">
                  Requesting <strong className="text-navy">{product.title}</strong> for{' '}
                  <strong className="text-navy">₹{product.price}</strong>.
                </p>
                <div>
                  <label className="block text-xs font-bold text-navy">
                    Message to {product.sellerName}
                  </label>
                  <textarea
                    rows={3}
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="Suggest a campus meetup spot and time..."
                    className="input-field mt-1.5"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setModalMode(null)} className="btn-outline">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Send Request
                  </button>
                </div>
              </form>
            )}

            {modalMode === 'exchange' && (
              <form onSubmit={handleExchangeSubmit} className="mt-4 space-y-4">
                <p className="text-xs text-charcoal-muted">
                  Seller prefers: <strong className="text-navy">{product.preferredExchange || 'Any useful academic resource'}</strong>
                </p>

                {myActiveListings.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-navy">
                      Select one of your listed items
                    </label>
                    <select
                      value={selectedSwapId}
                      onChange={(e) => setSelectedSwapId(e.target.value)}
                      className="input-field mt-1.5"
                    >
                      <option value="">-- Choose your listing (or type below) --</option>
                      {myActiveListings.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} ({item.condition})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-navy">
                    Or describe the item you want to swap
                  </label>
                  <input
                    type="text"
                    value={customSwapItem}
                    onChange={(e) => setCustomSwapItem(e.target.value)}
                    placeholder="e.g., Head First Java 3rd Edition (Like New)"
                    className="input-field mt-1.5"
                    disabled={Boolean(selectedSwapId)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-navy">Note (optional)</label>
                  <textarea
                    rows={2}
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="Mention condition or meetup details..."
                    className="input-field mt-1.5"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setModalMode(null)} className="btn-outline">
                    Cancel
                  </button>
                  <button type="submit" className="btn-accent">
                    Send Exchange Proposal
                  </button>
                </div>
              </form>
            )}

            {modalMode === 'report' && (
              <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-navy">Reason</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="input-field mt-1.5"
                  >
                    <option>Inappropriate or misleading content</option>
                    <option>Suspected spam or duplicate listing</option>
                    <option>Prohibited non-campus item</option>
                    <option>Incomplete condition details</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-navy">Details</label>
                  <textarea
                    rows={3}
                    value={requestNote}
                    onChange={(e) => setRequestNote(e.target.value)}
                    placeholder="Tell campus moderators why this should be reviewed..."
                    className="input-field mt-1.5"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setModalMode(null)} className="btn-outline">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary bg-rose-600 hover:bg-rose-700">
                    Submit Report
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
