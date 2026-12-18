import React, { useState } from 'react';
import { X, ImagePlus, Repeat, Sparkles, AlertCircle, Loader2 } from 'lucide-react';
import { CATEGORIES, CONDITIONS } from '../../data/sampleData';
import { storageService } from '../../services/storageService';
import { createProductArtwork } from '../../utils/productArt';
import { useApp } from '../../context/AppContext';

export default function EditProductModal({ product, onClose, onSave }) {
  const { currentUser, showToast } = useApp();

  const [title, setTitle] = useState(product.title || '');
  const [category, setCategory] = useState(product.category || 'Textbooks');
  const [description, setDescription] = useState(product.description || '');
  const [price, setPrice] = useState(
    product.price !== undefined && product.price !== null ? String(product.price) : '0'
  );
  const [condition, setCondition] = useState(product.condition || 'Like New');
  const [location, setLocation] = useState(product.location || '');
  const [exchangeAvailable, setExchangeAvailable] = useState(
    Boolean(product.exchangeAvailable)
  );
  const [preferredExchange, setPreferredExchange] = useState(
    product.preferredExchange || ''
  );
  const [images, setImages] = useState(
    Array.isArray(product.images) ? product.images : []
  );

  const [errors, setErrors] = useState({});
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);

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

    const remainingSlots = 5 - images.length;
    if (remainingSlots <= 0) {
      showToast('Maximum of 5 product images reached.', 'info');
      return;
    }

    const validFiles = files.slice(0, remainingSlots);
    setUploadingImages(true);
    clearFieldError('images');
    try {
      const urls = await storageService.uploadProductImages(validFiles, currentUser?.id);
      setImages((prev) => [...prev, ...urls]);
      showToast(`${urls.length} image${urls.length > 1 ? 's' : ''} uploaded.`);
    } catch (err) {
      const msg = err?.message || 'Failed to upload product image(s).';
      setErrors((prev) => ({ ...prev, images: msg, form: msg }));
      showToast(msg, 'error');
    } finally {
      setUploadingImages(false);
    }
  };

  const handleAddSamplePreview = () => {
    if (images.length >= 5) return;
    const art = createProductArtwork({
      title: title || `${category} Resource`,
      subtitle: `${condition} • CampusSwap Preview`,
      category,
      variant: images.length,
    });
    setImages((prev) => [...prev, art]);
    clearFieldError('images');
  };

  const removeImage = (index) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const validate = () => {
    const nextErrors = {};
    if (!title.trim() || title.trim().length < 4) {
      nextErrors.title = 'Enter a title of at least 4 characters.';
    }
    if (!description.trim() || description.trim().length < 15) {
      nextErrors.description = 'Description must be at least 15 characters.';
    }
    if (price === '' || Number.isNaN(Number(price)) || Number(price) < 0) {
      nextErrors.price = 'Enter a valid non-negative price (0 for Money-Free Swap).';
    }
    if (images.length === 0) {
      nextErrors.images = 'Keep or upload at least 1 product image.';
    }

    if (Object.keys(nextErrors).length > 0) {
      const firstMsg = Object.values(nextErrors)[0];
      nextErrors.form = 'Please fix the highlighted fields before saving.';
      setErrors(nextErrors);
      showToast(firstMsg, 'error');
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

    setSaving(true);
    try {
      await onSave(product.id, {
        title,
        description,
        category,
        price: Number(price),
        condition,
        location,
        exchangeAvailable,
        preferredExchange,
        images,
      });
      onClose();
    } catch (err) {
      setErrors({ form: err?.message || 'Failed to save listing updates.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/50 p-4 backdrop-blur-sm">
      <div className="campus-card max-h-[92vh] w-full max-w-2xl overflow-y-auto p-6 shadow-elevated sm:p-7">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-xl font-extrabold text-navy">Edit Listing</h2>
            <p className="text-xs text-charcoal-muted">
              Update your product details and save changes to CampusSwap.
            </p>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy"
            aria-label="Close edit modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form noValidate onSubmit={handleSubmit} className="mt-5 space-y-5">
          {errors.form && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errors.form}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Title *
              </label>
              <input
                type="text"
                value={title}
                disabled={saving}
                onChange={(e) => {
                  setTitle(e.target.value);
                  clearFieldError('title');
                }}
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
                disabled={saving}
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

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-navy">
              Description *
            </label>
            <textarea
              rows={3}
              value={description}
              disabled={saving}
              onChange={(e) => {
                setDescription(e.target.value);
                clearFieldError('description');
              }}
              className="input-field mt-1.5"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Price (₹) *
              </label>
              <input
                type="number"
                min={0}
                value={price}
                disabled={saving}
                onChange={(e) => {
                  setPrice(e.target.value);
                  clearFieldError('price');
                }}
                className="input-field mt-1.5"
              />
              {errors.price && <p className="mt-1 text-xs text-rose-600">{errors.price}</p>}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Condition *
              </label>
              <select
                value={condition}
                disabled={saving}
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
                Location
              </label>
              <input
                type="text"
                value={location}
                disabled={saving}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Hostel A / Library"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-mint-100 bg-mint-50/60 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Repeat className="h-4 w-4 text-mint" />
                <span className="text-sm font-bold text-navy">Exchange Availability</span>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-navy">
                <input
                  type="checkbox"
                  checked={exchangeAvailable}
                  disabled={saving}
                  onChange={(e) => setExchangeAvailable(e.target.checked)}
                  className="h-4 w-4 rounded accent-mint"
                />
                Open to Money-Free Exchange
              </label>
            </div>

            {exchangeAvailable && (
              <div>
                <label className="block text-xs font-bold text-navy">
                  Preferred Exchange Items
                </label>
                <input
                  type="text"
                  value={preferredExchange}
                  disabled={saving}
                  onChange={(e) => setPreferredExchange(e.target.value)}
                  placeholder="e.g., Java Textbook or Casio fx-991EX"
                  className="input-field mt-1 bg-white"
                />
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                Product Images ({images.length}/5) *
              </label>
              <button
                type="button"
                disabled={saving || uploadingImages || images.length >= 5}
                onClick={handleAddSamplePreview}
                className="inline-flex items-center gap-1 text-xs font-bold text-skyaccent-600 hover:underline disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Generate Sample Preview
              </button>
            </div>

            <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-xs font-semibold text-navy hover:border-skyaccent hover:bg-skyaccent-50/40">
              <ImagePlus className="h-4 w-4 text-skyaccent" />
              <span>
                {uploadingImages ? 'Uploading images...' : 'Add more product images'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={saving || uploadingImages}
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>
            {errors.images && <p className="mt-1 text-xs text-rose-600">{errors.images}</p>}

            {images.length > 0 && (
              <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                {images.map((src, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={src}
                      alt={`Product preview ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => removeImage(idx)}
                      className="absolute right-1 top-1 rounded-full bg-navy/80 p-1 text-white hover:bg-rose-600"
                      aria-label="Remove image"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="btn-outline"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImages}
              className="btn-primary"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {uploadingImages
                ? 'Uploading Images...'
                : saving
                  ? 'Saving Changes...'
                  : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
