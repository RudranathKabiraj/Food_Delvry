'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Clock,
  Copy,
  Percent,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import { GlassCard, SpringButton } from '@food-delvry/ui';
import { CustomerHeader } from '@/components/glass/CustomerHeader';
import { CustomerFooter } from '@/components/glass/CustomerFooter';
import { DEMO_RESTAURANTS } from '@/features/customer/types';
import { useLiveStoreStatus } from '@/features/customer/useLiveStoreStatus';
import { useLiveRatings } from '@/features/customer/useLiveRatings';
import { useLocation } from '@/features/customer/LocationContext';

const COUPONS = [
  {
    code: 'GLASS50',
    title: 'Flat 50% OFF up to ₹100',
    subtitle: 'Valid on orders above ₹249 across partner kitchens',
    tag: 'BEST VALUE',
  },
  {
    code: 'FREEDEL',
    title: 'Zero Delivery Fee',
    subtitle: 'Free express delivery on your next 3 orders',
    tag: 'POPULAR',
  },
  {
    code: 'BITE125',
    title: 'Extra ₹125 Instant Savings',
    subtitle: 'On orders above ₹599 with UPI / Razorpay',
    tag: 'BANK OFFER',
  },
];

export default function OffersPage() {
  const { location } = useLocation();
  const storeStatus = useLiveStoreStatus();
  const { getRestaurantRating } = useLiveRatings();

  const [onlyOpen, setOnlyOpen] = useState(false);
  const [onlyPureVeg, setOnlyPureVeg] = useState(false);
  const [onlyTopRated, setOnlyTopRated] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const areaRestaurants = useMemo(() => {
    const inArea = DEMO_RESTAURANTS.filter(
      (r) => r.area.toLowerCase() === location.area.toLowerCase(),
    );
    const base = inArea.length > 0 ? inArea : DEMO_RESTAURANTS;

    return base
      .map((r) => {
        const live = storeStatus[r.id];
        const rating = getRestaurantRating(r.id, r.ratingAvg, r.ratingCount);
        return {
          ...r,
          imageUrl: live?.coverImageUrl ?? r.imageUrl,
          ratingAvg: rating.ratingAvg,
          ratingCount: rating.ratingCount,
          isOpen: live?.isOpen ?? true,
        };
      })
      .filter((r) => {
        if (onlyOpen && !r.isOpen) return false;
        if (onlyPureVeg && !r.isPureVeg) return false;
        if (onlyTopRated && r.ratingAvg < 4.6) return false;
        return true;
      });
  }, [location.area, storeStatus, getRestaurantRating, onlyOpen, onlyPureVeg, onlyTopRated]);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2200);
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <CustomerHeader />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-7 px-3.5 pt-5 pb-28 sm:gap-9 sm:px-6 sm:pt-8 sm:pb-16">
        {/* Hero Banner */}
        <section className="liquid-glass relative overflow-hidden rounded-3xl p-6 sm:p-10">
          <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[var(--accent)]/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-12 left-1/3 h-48 w-48 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="relative flex flex-col gap-2">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--accent)]/15 px-3 py-1 text-xs font-bold text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              Curated Deals in {location.area}
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl">
              Restaurants With Great Offers
            </h1>
            <p className="max-w-2xl text-xs text-[var(--text-secondary)] sm:text-sm">
              Handpicked savings, flat percentage discounts, and instant UPI
              cashback across top kitchens near {location.area}.
            </p>
          </div>
        </section>

        {/* Coupon Highlights */}
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
            Featured Promo Codes
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {COUPONS.map((c) => {
              const copied = copiedCode === c.code;
              return (
                <GlassCard
                  key={c.code}
                  className="flex flex-col justify-between gap-3 p-4"
                >
                  <div>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-500">
                      {c.tag}
                    </span>
                    <h3 className="mt-2 text-sm font-extrabold sm:text-base">
                      {c.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {c.subtitle}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-black/5 pt-2.5 dark:border-white/10">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold text-[var(--accent)]">
                      <Tag className="h-3.5 w-3.5" />
                      {c.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCode(c.code)}
                      className="liquid-glass inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer hover:opacity-90 active:scale-95"
                    >
                      {copied ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-500" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </section>

        {/* Filter Chips */}
        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">
              Deals Near {location.area}
            </h2>
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setOnlyOpen((v) => !v)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                  onlyOpen
                    ? 'bg-[var(--accent)] text-white'
                    : 'liquid-glass text-[var(--text-primary)]'
                }`}
              >
                Open Now
              </button>
              <button
                type="button"
                onClick={() => setOnlyTopRated((v) => !v)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                  onlyTopRated
                    ? 'bg-[var(--accent)] text-white'
                    : 'liquid-glass text-[var(--text-primary)]'
                }`}
              >
                Rating 4.6+
              </button>
              <button
                type="button"
                onClick={() => setOnlyPureVeg((v) => !v)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                  onlyPureVeg
                    ? 'bg-[var(--accent)] text-white'
                    : 'liquid-glass text-[var(--text-primary)]'
                }`}
              >
                Pure Veg
              </button>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {areaRestaurants.map((r) => (
              <Link key={r.id} href={`/restaurants/${r.id}`} className="group">
                <GlassCard interactive className="flex h-full flex-col gap-3 p-3.5">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-black/10">
                    <img
                      src={r.imageUrl}
                      alt={r.name}
                      className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                        !r.isOpen ? 'grayscale brightness-75' : ''
                      }`}
                    />
                    <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
                    <span className="absolute bottom-2.5 left-3 text-sm font-extrabold text-white">
                      {r.name}
                    </span>
                    <span className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[11px] font-bold text-white">
                      <Star className="h-3 w-3 fill-current" />
                      {r.ratingAvg.toFixed(1)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                    <span className="truncate">{r.cuisineTags.join(' • ')}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold">
                      <Clock className="h-3 w-3 text-[var(--accent)]" />
                      {r.etaMins} mins
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 rounded-2xl bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Percent className="h-3.5 w-3.5" />
                      {r.offerLabel ?? 'FLAT 20% OFF ON ALL DISHES'}
                    </span>
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        </section>

        {/* Popular Cuisines Discovery */}
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
            Explore Cuisines with Offers
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {['Risotto Bowls', 'South Indian Dosas', 'Wood-Fired Pizzas', 'Protein Grill'].map(
              (label) => (
                <Link key={label} href="/search">
                  <div className="liquid-glass rounded-2xl px-4 py-3 text-center text-xs font-bold hover:border-[var(--accent)]/40 transition">
                    {label}
                  </div>
                </Link>
              ),
            )}
          </div>
          <div className="pt-2">
            <Link href="/">
              <SpringButton variant="glass">Browse All Restaurants</SpringButton>
            </Link>
          </div>
        </section>
      </main>

      <CustomerFooter />
    </div>
  );
}
