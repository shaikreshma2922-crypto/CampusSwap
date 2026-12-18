import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, Repeat, ShieldCheck, ArrowUpRight, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';

const CONDITION_STYLES = {
  New: 'bg-mint-50 text-mint-700 border-mint-100',
  'Like New': 'bg-skyaccent-50 text-navy border-skyaccent-100',
  Good: 'bg-amber-50 text-amber-800 border-amber-200',
  Used: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function ProductCard({ product, matchReason }) {
  const { wishlistIds, toggleWishlist } = useApp();
  const isSaved = wishlistIds.includes(product.id);
  const isFreeSwapOnly = product.price === 0 && product.exchangeAvailable;

  return (
    <article className="campus-card-hover group flex flex-col overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Link to={`/product/${product.id}`} className="block h-full w-full">
          <img
            src={product.images?.[0]}
            alt={product.title}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>

        {/* Top badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${
              CONDITION_STYLES[product.condition] || CONDITION_STYLES.Good
            }`}
          >
            {product.condition}
          </span>
          {product.exchangeAvailable && (
            <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              <Repeat className="h-3 w-3" />
              Swap Open
            </span>
          )}
        </div>

        {/* Wishlist Heart */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-all ${
            isSaved
              ? 'bg-rose-500 text-white'
              : 'bg-white/90 text-slate-600 hover:bg-white hover:text-rose-500'
          }`}
        >
          <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {matchReason && (
          <div className="absolute bottom-2.5 left-3 right-3">
            <span className="inline-flex max-w-full items-center gap-1 truncate rounded-lg bg-navy/90 px-2.5 py-1 text-[11px] font-medium text-skyaccent-100 backdrop-blur-sm">
              <Sparkles className="h-3 w-3 shrink-0 text-skyaccent" />
              <span className="truncate">{matchReason}</span>
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-semibold text-skyaccent-600">{product.category}</span>
          <span className="inline-flex items-center gap-1 truncate">
            <ShieldCheck className="h-3.5 w-3.5 text-mint shrink-0" />
            <span className="truncate">{product.collegeName}</span>
          </span>
        </div>

        <Link to={`/product/${product.id}`} className="mt-1.5 block">
          <h3 className="line-clamp-2 text-base font-bold text-navy group-hover:text-skyaccent-600 transition-colors">
            {product.title}
          </h3>
        </Link>

        <div className="mt-2 flex items-baseline gap-2">
          {isFreeSwapOnly ? (
            <span className="text-lg font-extrabold text-mint">Money-Free Swap</span>
          ) : (
            <>
              <span className="text-xl font-extrabold text-navy">₹{product.price}</span>
              {product.originalPrice && (
                <span className="text-xs text-slate-400 line-through">
                  ₹{product.originalPrice}
                </span>
              )}
            </>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="min-w-0">
            <p className="truncate font-semibold text-charcoal">{product.sellerName}</p>
            <p className="inline-flex items-center gap-1 truncate text-[11px] text-slate-400">
              <MapPin className="h-3 w-3 shrink-0" />
              {product.location}
            </p>
          </div>

          <Link
            to={`/product/${product.id}`}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-navy-50 px-3 py-1.5 text-xs font-bold text-navy transition-colors hover:bg-navy hover:text-white"
          >
            View Details
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
