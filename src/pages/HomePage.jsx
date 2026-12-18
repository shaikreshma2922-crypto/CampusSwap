import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  Cpu,
  FlaskConical,
  FileText,
  PenTool,
  Compass,
  ArrowRight,
  Repeat,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  MessageSquare,
  CheckCircle2,
  Leaf,
  Users,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ProductCard from '../components/marketplace/ProductCard';

const CATEGORY_CARDS = [
  {
    name: 'Textbooks',
    icon: BookOpen,
    countLabel: 'CSE, ECE, Mech & More',
    accent: 'bg-skyaccent-50 text-skyaccent-600',
  },
  {
    name: 'Electronics',
    icon: Cpu,
    countLabel: 'Calculators, Arduino & Gear',
    accent: 'bg-navy-50 text-navy',
  },
  {
    name: 'Lab Equipment',
    icon: FlaskConical,
    countLabel: 'Lab Coats, Kits & Optics',
    accent: 'bg-mint-50 text-mint-700',
  },
  {
    name: 'Notes',
    icon: FileText,
    countLabel: 'Handwritten & Exam Prep',
    accent: 'bg-amber-50 text-amber-700',
  },
  {
    name: 'Stationery',
    icon: PenTool,
    countLabel: 'Notebooks, Pens & Sets',
    accent: 'bg-indigo-50 text-indigo-700',
  },
  {
    name: 'Engineering Tools',
    icon: Compass,
    countLabel: 'Mini Drafters & Scales',
    accent: 'bg-emerald-50 text-emerald-700',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: ShieldCheck,
    title: 'Verify Your Campus Identity',
    desc: 'Sign up with your college email so you trade exclusively with verified peers on campus.',
  },
  {
    step: '02',
    icon: UploadCloud,
    title: 'List or Discover Resources',
    desc: 'Post textbooks, calculators, or lab gear in under a minute—set a student-friendly price or mark for Money-Free Swap.',
  },
  {
    step: '03',
    icon: MessageSquare,
    title: 'Request, Chat & Swap Safely',
    desc: 'Send purchase or exchange proposals, coordinate pickup near the library or hostel gate, and mark completed.',
  },
];

const WHY_CHOOSE = [
  {
    icon: Repeat,
    title: 'Money-Free Exchange',
    desc: 'Trade a Python textbook for a Java book or a mini drafter for a scientific calculator without spending a rupee.',
    color: 'text-mint bg-mint-50',
  },
  {
    icon: ShieldCheck,
    title: 'Campus-Only Trust',
    desc: 'Every listing shows college affiliation and verified student status—no anonymous external shipping hassles.',
    color: 'text-skyaccent-600 bg-skyaccent-50',
  },
  {
    icon: Sparkles,
    title: 'Smart Product Matching',
    desc: 'Rule-based matching surfaces textbooks and equipment aligned with your courses, searches, and swap offers.',
    color: 'text-navy bg-navy-50',
  },
  {
    icon: Leaf,
    title: 'Sustainable Campus Circularity',
    desc: 'Extend the life of lab coats, reference books, and hardware kits across incoming student batches.',
    color: 'text-emerald-700 bg-emerald-50',
  },
];

const SAMPLE_COMMUNITY_STATS = [
  { label: 'Verified Students (Sample)', value: '2,480+', icon: Users },
  { label: 'Resources Shared (Sample)', value: '1,340+', icon: BookOpen },
  { label: 'Money-Free Swaps (Sample)', value: '620+', icon: Repeat },
  { label: 'Avg. Student Savings (Sample)', value: '₹4,200', icon: Wallet },
];

export default function HomePage() {
  const { products, recordSearchTerm } = useApp();
  const [heroQuery, setHeroQuery] = useState('');
  const navigate = useNavigate();

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 4),
    [products]
  );

  const recentProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 4),
    [products]
  );

  const handleHeroSearch = (e) => {
    e.preventDefault();
    if (heroQuery.trim()) {
      recordSearchTerm(heroQuery);
      navigate(`/marketplace?q=${encodeURIComponent(heroQuery.trim())}`);
    } else {
      navigate('/marketplace');
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy via-navy-700 to-navy-900 py-16 text-white sm:py-24">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-skyaccent/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-mint/15 blur-3xl" />

        <div className="campus-container relative grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-skyaccent-100 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-skyaccent" />
              Exclusive Student-to-Student Campus Marketplace
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Buy Less. Share More.{' '}
              <span className="text-skyaccent">Swap Smarter.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              CampusSwap connects verified college students to buy, sell, and exchange
              used textbooks, scientific calculators, lab coats, engineering tools, notes,
              and electronics—saving money every semester.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col gap-2 rounded-2xl bg-white p-2 shadow-elevated sm:flex-row sm:items-center"
            >
              <div className="flex flex-1 items-center gap-3 px-3">
                <Search className="h-5 w-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search textbooks, Casio fx-991EX, mini drafter, notes..."
                  className="w-full py-2.5 text-sm text-charcoal placeholder:text-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-secondary py-3 px-6">
                Search Campus
              </button>
            </form>

            {/* Primary CTA Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link to="/marketplace" className="btn-accent py-3 px-6 text-sm">
                Browse Marketplace
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/upload"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-all hover:bg-white/20"
              >
                List Your Item
              </Link>
            </div>
          </div>

          {/* Right Highlight Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md shadow-elevated">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-skyaccent-100">
                  Money-Free Exchange Highlight
                </span>
                <span className="rounded-full bg-mint px-2.5 py-0.5 text-[11px] font-bold text-white">
                  ₹0 Swap
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <div className="rounded-2xl bg-white p-4 text-charcoal shadow-sm">
                  <p className="text-xs font-semibold text-skyaccent-600">Offering</p>
                  <p className="mt-0.5 font-bold text-navy">
                    Python Crash Course + Flask Workbook
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Aarav Sharma • NIT Central Campus
                  </p>
                </div>

                <div className="flex justify-center">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-mint text-white shadow-md">
                    <Repeat className="h-4 w-4" />
                  </div>
                </div>

                <div className="rounded-2xl bg-white p-4 text-charcoal shadow-sm">
                  <p className="text-xs font-semibold text-mint-700">Swapping For</p>
                  <p className="mt-0.5 font-bold text-navy">
                    Head First Java &amp; OOP Design Patterns
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Priya Nair • NIT Central Campus
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs text-slate-200">
                <CheckCircle2 className="h-4 w-4 text-mint shrink-0" />
                Zero platform fees. Meet on campus and swap directly.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="campus-container py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-skyaccent-600">
              Browse by Category
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-navy sm:text-3xl">
              Everything You Need for the Semester
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-navy hover:text-skyaccent-600"
          >
            Explore all categories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_CARDS.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.name}
                to={`/marketplace?category=${encodeURIComponent(cat.name)}`}
                className="campus-card-hover flex items-center gap-4 p-5"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${cat.accent}`}
                >
                  <Icon className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-navy">{cat.name}</h3>
                  <p className="truncate text-xs text-charcoal-muted">{cat.countLabel}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Products */}
      <section className="campus-container py-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-mint-700">
              Top Student Picks
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-navy sm:text-3xl">
              Featured Campus Listings
            </h2>
          </div>
          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-navy hover:text-skyaccent-600"
          >
            View Marketplace
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Recently Listed Items */}
      <section className="campus-container py-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-skyaccent-600">
              Fresh on Campus
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-navy sm:text-3xl">
              Recently Listed Items
            </h2>
          </div>
          <Link
            to="/marketplace?sort=latest"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-navy hover:text-skyaccent-600"
          >
            See latest drops
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {recentProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* How CampusSwap Works */}
      <section className="bg-white py-16 border-y border-slate-200/80">
        <div className="campus-container">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-skyaccent-600">
              Simple 3-Step Flow
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-navy sm:text-3xl">
              How CampusSwap Works
            </h2>
            <p className="mt-2 text-sm text-charcoal-muted">
              Built for fast, safe peer-to-peer handoffs right inside your college campus.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="campus-card relative p-6">
                  <span className="text-xs font-extrabold text-skyaccent-600">
                    STEP {item.step}
                  </span>
                  <div className="mt-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-white">
                    <Icon className="h-6 w-6 text-skyaccent" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-navy">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why Choose CampusSwap */}
      <section className="campus-container py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-mint-700">
            Designed for College Life
          </span>
          <h2 className="mt-2 text-2xl font-extrabold text-navy sm:text-3xl">
            Why Choose CampusSwap
          </h2>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_CHOOSE.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="campus-card p-6">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${feat.color}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-navy">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Community Statistics (Clearly Marked Sample Data) */}
      <section className="campus-container pb-6">
        <div className="rounded-3xl bg-navy p-8 text-white shadow-elevated sm:p-10">
          <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-skyaccent-100">
                Sample Community Metrics (Demo Data)
              </span>
              <h2 className="mt-2 text-2xl font-extrabold">
                Growing Campus Circular Economy
              </h2>
            </div>
            <Link to="/register" className="btn-accent shrink-0">
              Join Your Campus
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SAMPLE_COMMUNITY_STATS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-white/10 bg-white/5 p-5"
                >
                  <Icon className="h-5 w-5 text-skyaccent" />
                  <p className="mt-3 text-3xl font-extrabold text-white">{stat.value}</p>
                  <p className="mt-1 text-xs font-medium text-slate-300">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
