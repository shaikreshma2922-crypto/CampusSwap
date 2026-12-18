import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  UploadCloud,
  ImagePlus,
  X,
  Repeat,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { CATEGORIES, CONDITIONS } from '../data/sampleData';
import { useApp } from '../context/AppContext';
import { storageService } from '../services/storageService';
import { createProductArtwork } from '../utils/productArt';

export default function UploadItemPage() {
  const { currentUser, addProduct, showToast, isSupabaseConfigured } = useApp();
  const navigate = useNavigate();
  const formRef = useRef(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Textbooks');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [condition, setCondition] = useState('Like New');
  const [location, setLocation] = useState('');
  const [exchangeAvailable, setExchangeAvailable] = useState(true);
  const [exchangeOnly, setExchangeOnly] = useState(false);
  const [preferredExchange, setPreferredExchange] = useState('');
  const [previews, setPreviews] = useState([]);
  const [errors, setErrors] = useState({});
  const [uploadingImages, setUploadingImages] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const clearFieldError = (field) => {
    setErrors((prev) => {
      if (!prev[field] && !prev.form) return prev;
      return { ...prev, [field]: '', form: '' };
    });
  };

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = 5 - previews.length;
    if (remainingSlots <= 0) {
      showToast('Maximum of 5 product images reached.', 'info');
      return;
    }

    const validFiles = files.slice(0, remainingSlots);
    setUploadingImages(true);
    clearFieldError('images');
    try {
      const urls = await storageService.uploadProductImages(validFiles, currentUser?.id);
      setPreviews((prev) => [...prev, ...urls]);
      showToast(`${urls.length} image${urls.length > 1 ? 's' : ''} uploaded.`);
    } catch (err) {
      const message = err?.message || 'Failed to upload product image(s).';
      setErrors((prev) => ({ ...prev, images: message, form: message }));
      showToast(message, 'error');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleAddSamplePreview = () => {
    if (previews.length >= 5) return;
    const art = createProductArtwork({
      title: title || `${category} Resource`,
      subtitle: `${condition} • CampusSwap Preview`,
      category,
      variant: previews.length,
    });
    setPreviews((prev) => [...prev, art]);
    clearFieldError('images');
  };

  const removeImage = (index) => {
    setPreviews((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validate = () => {
    const nextErrors = {};
    if (!title.trim() || title.trim().length < 4) {
      nextErrors.title = 'Enter a descriptive title (at least 4 characters).';
    }
    if (!description.trim() || description.trim().length < 15) {
      nextErrors.description = 'Add at least 15 characters describing item condition and edition.';
    }
    if (!exchangeOnly && (price === '' || Number.isNaN(Number(price)) || Number(price) < 0)) {
      nextErrors.price = 'Enter a valid price or enable Money-Free Exchange Only.';
    }
    if (exchangeOnly && !preferredExchange.trim()) {
      nextErrors.preferredExchange =
        'Specify what items you would accept in exchange (e.g., Java textbook).';
    }
    if (previews.length === 0) {
      nextErrors.images = 'Upload at least 1 product image (or generate a sample preview).';
    }

    if (Object.keys(nextErrors).length > 0) {
      const firstMessage = Object.values(nextErrors)[0];
      nextErrors.form = 'Please fix the highlighted fields before submitting.';
      setErrors(nextErrors);
      showToast(firstMessage, 'error');
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return false;
    }

    setErrors({});
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (uploadingImages) {
      showToast('Please wait for image uploads to finish.', 'info');
      return;
    }
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await addProduct({
        title,
        category,
        description,
        price: exchangeOnly ? 0 : Number(price),
        originalPrice: originalPrice ? Number(originalPrice) : null,
        condition,
        location: location.trim() || `${currentUser?.collegeName || 'Campus'} Main Gate`,
        exchangeAvailable: exchangeAvailable || exchangeOnly,
        exchangeOnly,
        preferredExchange:
          preferredExchange.trim() ||
          (exchangeAvailable ? 'Open to relevant student textbooks or gear' : ''),
        images: previews,
      });
      if (created?.id) {
        navigate(`/product/${created.id}`);
      } else {
        navigate('/marketplace');
      }
    } catch (err) {
      const message = err?.message || 'Failed to publish listing. Please try again.';
      setErrors({ form: message });
      showToast(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="campus-container py-16">
        <div className="campus-card mx-auto max-w-lg p-8 text-center">
          <UploadCloud className="mx-auto h-12 w-12 text-skyaccent" />
          <h1 className="mt-4 text-2xl font-extrabold text-navy">
            Sign in to List an Item
          </h1>
          <p className="mt-2 text-sm text-charcoal-muted">
            CampusSwap requires an active student account so buyers and swap partners know
            which college campus you belong to.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link to="/login" className="btn-primary">
              Student Login
            </Link>
            <Link to="/register" className="btn-outline">
              Register Free
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="campus-container py-10">
      <div className="mx-auto max-w-3xl">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-mint-700">
            Sell or Swap on Campus
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-navy">List Your Item</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Posting as <strong>{currentUser.fullName}</strong>
            {currentUser.collegeName ? ` (${currentUser.collegeName})` : ''}
          </p>
        </div>

        <form
          ref={formRef}
          noValidate
          onSubmit={handleSubmit}
          className="campus-card mt-6 space-y-6 p-6 sm:p-8"
        >
          {errors.form && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errors.form}
            </div>
          )}

          {/* Title & Category */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Product Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearFieldError('title');
                }}
                placeholder="e.g., Operating System Concepts (Galvin)"
                className="input-field mt-1.5"
              />
              {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field mt-1.5"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy">
              Description *
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError('description');
              }}
              placeholder="Include edition, usage duration, included accessories, or any markings..."
              className="input-field mt-1.5"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
            )}
          </div>

          {/* Condition, Price, Original Price, Location */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Condition *
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="input-field mt-1.5"
              >
                {CONDITIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Price (₹) {exchangeOnly ? '(₹0 Swap)' : '*'}
              </label>
              <input
                type="number"
                min={0}
                value={exchangeOnly ? 0 : price}
                disabled={exchangeOnly}
                onChange={(e) => {
                  setPrice(e.target.value);
                  clearFieldError('price');
                }}
                placeholder="e.g., 450"
                className="input-field mt-1.5 disabled:bg-slate-100"
              />
              {errors.price && <p className="mt-1 text-xs text-rose-600">{errors.price}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Original Price (Opt.)
              </label>
              <input
                type="number"
                min={0}
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                placeholder="e.g., 899"
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Campus Spot
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Hostel A / Library"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          {/* Exchange Availability */}
          <div className="rounded-2xl border border-mint-100 bg-mint-50/60 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint text-white">
                  <Repeat className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-navy">Money-Free Exchange Option</p>
                  <p className="text-xs text-charcoal-muted">
                    Allow verified students to propose swapping items instead of paying cash.
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-bold text-navy">
                <input
                  type="checkbox"
                  checked={exchangeAvailable}
                  onChange={(e) => {
                    setExchangeAvailable(e.target.checked);
                    if (!e.target.checked) {
                      setExchangeOnly(false);
                      clearFieldError('preferredExchange');
                    }
                  }}
                  className="h-4 w-4 rounded accent-mint"
                />
                Open to Exchange
              </label>
            </div>

            {exchangeAvailable && (
              <div className="space-y-3 border-t border-mint-100 pt-3">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-mint-700">
                  <input
                    type="checkbox"
                    checked={exchangeOnly}
                    onChange={(e) => {
                      setExchangeOnly(e.target.checked);
                      clearFieldError('price');
                      clearFieldError('preferredExchange');
                    }}
                    className="h-4 w-4 rounded accent-mint"
                  />
                  Money-Free Exchange Only (List at ₹0 for straight swap)
                </label>

                <div>
                  <label className="block text-xs font-bold text-navy">
                    Preferred Exchange Items {exchangeOnly ? '*' : '(Optional)'}
                  </label>
                  <input
                    type="text"
                    value={preferredExchange}
                    onChange={(e) => {
                      setPreferredExchange(e.target.value);
                      clearFieldError('preferredExchange');
                    }}
                    placeholder="e.g., Java Textbook, Casio fx-991EX, or GATE CS Notes"
                    className="input-field mt-1.5 bg-white"
                  />
                  {errors.preferredExchange && (
                    <p className="mt-1 text-xs text-rose-600">{errors.preferredExchange}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Multiple Image Uploads */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Product Photos ({previews.length}/5) *
              </label>
              <button
                type="button"
                onClick={handleAddSamplePreview}
                className="inline-flex items-center gap-1 text-xs font-bold text-skyaccent-600 hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Generate Sample Preview
              </button>
            </div>

            <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/60 px-6 py-8 text-center transition-colors hover:border-skyaccent hover:bg-skyaccent-50/40">
              <ImagePlus className="h-8 w-8 text-skyaccent" />
              <p className="mt-2 text-sm font-semibold text-navy">
                {uploadingImages
                  ? 'Uploading product images...'
                  : 'Click to upload multiple product images'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                PNG, JPG, or WEBP • Stored via Supabase Storage when connected
              </p>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={uploadingImages}
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>
            {errors.images && <p className="mt-1 text-xs text-rose-600">{errors.images}</p>}

            {previews.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {previews.map((src, idx) => (
                  <div
                    key={idx}
                    className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    <img src={src} alt={`Preview ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute right-1.5 top-1.5 rounded-full bg-navy/80 p-1 text-white opacity-90 hover:bg-rose-600"
                      aria-label="Remove image"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errors.form && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {errors.form}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <span className="inline-flex items-center gap-1.5 text-xs text-charcoal-muted">
              <CheckCircle2 className="h-4 w-4 text-mint" />
              {isSupabaseConfigured
                ? 'Published directly to your Supabase marketplace'
                : 'Visible immediately in Marketplace demo state'}
            </span>

            <button
              type="submit"
              disabled={submitting || uploadingImages}
              className="btn-primary px-8 py-3"
            >
              {uploadingImages
                ? 'Uploading Images...'
                : submitting
                  ? 'Publishing...'
                  : 'Submit Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
