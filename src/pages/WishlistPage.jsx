import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Heart, Trash2, ArrowUpRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import EmptyState from '../components/common/EmptyState';

export default function WishlistPage() {
  const { products, wishlistIds, toggleWishlist } = useApp();

  const savedProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  return (
    <div className="campus-container py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-navy">Saved Wishlist</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Keep track of textbooks, calculators, and swap-ready campus gear.
          </p>
        </div>
        <Link to="/marketplace" className="btn-outline">
          Browse More Items
        </Link>
      </div>

      <div className="mt-8">
        {savedProducts.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart icon on any CampusSwap listing to save textbooks or lab tools for later."
            action={
              <Link to="/marketplace" className="btn-primary">
                Explore Marketplace
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {savedProducts.map((item) => (
              <div key={item.id} className="campus-card overflow-hidden flex flex-col">
                <Link to={`/product/${item.id}`} className="aspect-[4/3] bg-slate-100 block overflow-hidden">
                  <img
                    src={item.images?.[0]}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </Link>
                <div className="flex flex-1 flex-col p-5">
                  <span className="text-xs font-bold text-skyaccent-600">{item.category}</span>
                  <Link to={`/product/${item.id}`}>
                    <h2 className="mt-1 text-lg font-bold text-navy hover:text-skyaccent-600">
                      {item.title}
                    </h2>
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">
                    {item.sellerName} • {item.collegeName}
                  </p>
                  <p className="mt-3 text-xl font-extrabold text-navy">
                    {item.price === 0 && item.exchangeAvailable
                      ? 'Money-Free Swap'
                      : `₹${item.price}`}
                  </p>

                  <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-4">
                    <Link to={`/product/${item.id}`} className="btn-primary flex-1 py-2 text-xs">
                      View Details
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(item.id)}
                      className="btn-outline py-2 px-3 text-xs text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
