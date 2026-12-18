import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Repeat,
  RotateCcw,
  Sparkles,
  PackageSearch,
} from 'lucide-react';
import { CATEGORIES, CONDITIONS } from '../data/sampleData';
import { useApp } from '../context/AppContext';
import ProductCard from '../components/marketplace/ProductCard';
import EmptyState from '../components/common/EmptyState';
import { getSmartRecommendations } from '../utils/smartMatching';

export default function MarketplacePage() {
  const { products, currentUser, searchHistory, wishlistIds, recordSearchTerm } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [query, setQuery] = useState(() => searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState(
    () => searchParams.get('category') || 'All'
  );
  const [selectedCondition, setSelectedCondition] = useState('All');
  const [maxPrice, setMaxPrice] = useState(2000);
  const [exchangeOnly, setExchangeOnly] = useState(
    () => searchParams.get('exchange') === 'true'
  );
  const [sortBy, setSortBy] = useState(() => searchParams.get('sort') || 'latest');
  const [campusOnly, setCampusOnly] = useState(false);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    const cat = searchParams.get('category') || 'All';
    const ex = searchParams.get('exchange') === 'true';
    setQuery(q);
    setSelectedCategory(cat);
    setExchangeOnly(ex);
  }, [searchParams]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      recordSearchTerm(query);
    }
  };

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('All');
    setSelectedCondition('All');
    setMaxPrice(2000);
    setExchangeOnly(false);
    setCampusOnly(false);
    setSortBy('latest');
    setSearchParams({});
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();

    const list = products.filter((p) => {
      if (p.status !== 'active') return false;
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (selectedCondition !== 'All' && p.condition !== selectedCondition) return false;
      if (p.price > maxPrice) return false;
      if (exchangeOnly && !p.exchangeAvailable) return false;
      if (campusOnly && currentUser && p.collegeName !== currentUser.collegeName) {
        return false;
      }

      if (q) {
        const hay = `${p.title} ${p.description} ${p.category} ${p.sellerName} ${p.collegeName} ${p.preferredExchange}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }, [
    products,
    query,
    selectedCategory,
    selectedCondition,
    maxPrice,
    exchangeOnly,
    campusOnly,
    currentUser,
    sortBy,
  ]);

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

  return (
    <div className="campus-container py-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-navy">Campus Marketplace</h1>
          <p className="mt-1 text-sm text-charcoal-muted">
            Discover verified student textbooks, electronics, lab gear, and money-free swap offers.
          </p>
        </div>
        <Link to="/upload" className="btn-accent shrink-0">
          + List Your Item
        </Link>
      </div>

      {/* Search & Sort Bar */}
      <div className="campus-card mt-6 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => query.trim() && recordSearchTerm(query)}
              placeholder="Search by title, subject, keyword, or exchange preference..."
              className="input-field pl-10"
            />
          </form>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field w-auto min-w-[180px]"
              aria-label="Sort products"
            >
              <option value="latest">Sort: Latest Listed</option>
              <option value="price-asc">Sort: Price Low to High</option>
              <option value="price-desc">Sort: Price High to Low</option>
            </select>

            <button type="button" onClick={resetFilters} className="btn-outline py-2.5 px-4">
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Filters Sidebar + Product Results */}
      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <div className="campus-card sticky top-28 space-y-6 p-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <SlidersHorizontal className="h-4 w-4 text-skyaccent-600" />
              <h2 className="font-bold text-navy">Filters</h2>
            </div>

            {/* Category */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Category
              </label>
              <div className="mt-2.5 flex flex-col gap-1.5">
                {['All', ...CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                      selectedCategory === cat
                        ? 'bg-navy text-white'
                        : 'text-charcoal-muted hover:bg-slate-100 hover:text-navy'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Condition */}
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Condition
              </label>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {['All', ...CONDITIONS].map((cond) => (
                  <button
                    key={cond}
                    type="button"
                    onClick={() => setSelectedCondition(cond)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                      selectedCondition === cond
                        ? 'border-skyaccent bg-skyaccent text-white'
                        : 'border-slate-200 bg-white text-charcoal-muted hover:border-navy'
                    }`}
                  >
                    {cond}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="price-range"
                  className="text-xs font-bold uppercase tracking-wider text-slate-500"
                >
                  Max Price
                </label>
                <span className="text-sm font-bold text-navy">₹{maxPrice}</span>
              </div>
              <input
                id="price-range"
                type="range"
                min={0}
                max={2000}
                step={50}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="mt-2 w-full accent-navy"
              />
              <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                <span>₹0 (Free Swap)</span>
                <span>₹2,000+</span>
              </div>
            </div>

            {/* Toggles */}
            <div className="space-y-3 border-t border-slate-100 pt-4">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium text-charcoal">
                <span className="inline-flex items-center gap-2">
                  <Repeat className="h-4 w-4 text-mint" />
                  Money-Free Exchange
                </span>
                <input
                  type="checkbox"
                  checked={exchangeOnly}
                  onChange={(e) => setExchangeOnly(e.target.checked)}
                  className="h-4 w-4 rounded accent-mint"
                />
              </label>

              {currentUser && (
                <label className="flex cursor-pointer items-center justify-between gap-2 text-sm font-medium text-charcoal">
                  <span>My Campus Only</span>
                  <input
                    type="checkbox"
                    checked={campusOnly}
                    onChange={(e) => setCampusOnly(e.target.checked)}
                    className="h-4 w-4 rounded accent-navy"
                  />
                </label>
              )}
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9 space-y-10">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-medium text-charcoal-muted">
                Showing <strong className="text-navy">{filteredProducts.length}</strong>{' '}
                available items
              </p>
            </div>

            {filteredProducts.length === 0 ? (
              <EmptyState
                icon={PackageSearch}
                title="No matching listings found"
                description="Try clearing a filter, raising the price limit, or listing the resource you are looking to swap."
                action={
                  <button type="button" onClick={resetFilters} className="btn-primary">
                    Clear All Filters
                  </button>
                }
              />
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </div>

          {/* Smart Product Matching Section */}
          {smartMatches.length > 0 && (
            <section className="rounded-3xl border border-skyaccent-100 bg-gradient-to-br from-skyaccent-50/70 to-white p-6">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-skyaccent-600" />
                <h2 className="text-lg font-extrabold text-navy">
                  Smart Product Matching For You
                </h2>
              </div>
              <p className="mt-1 text-xs text-charcoal-muted">
                Matched using your search interests, campus affiliation, and preferred exchange keywords.
              </p>

              <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                {smartMatches.map(({ product, matchReason }) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    matchReason={matchReason}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
