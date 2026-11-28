'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, X, ArrowUpRight } from 'lucide-react';
import { CustomerHeader } from '@/components/glass/CustomerHeader';
import { DEMO_RESTAURANTS } from '@/features/customer/types';
import { useLocation } from '@/features/customer/LocationContext';

interface SearchResultItem {
  id: string;
  title: string;
  kind: 'Restaurant' | 'Dish';
  subtitle: string;
  imageUrl: string;
  href: string;
}

const POPULAR = [
  { label: 'Risotto', img: '/images/risotto.jpg' },
  { label: 'Chicken', img: '/images/chicken-bowl.jpg' },
  { label: 'Dosa', img: '/images/dosa.jpg' },
  { label: 'Pizza', img: '/images/pizza.jpg' },
];

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const { location } = useLocation();

  const results = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matches: SearchResultItem[] = [];
    for (const r of DEMO_RESTAURANTS.filter(
      (rest) => rest.area.toLowerCase() === location.area.toLowerCase(),
    )) {
      if (
        r.name.toLowerCase().includes(q) ||
        r.cuisineTags.some((t) => t.toLowerCase().includes(q))
      ) {
        matches.push({
          id: `rest-${r.id}`,
          title: r.name,
          kind: 'Restaurant',
          subtitle: `${r.area} • ${r.etaMins} mins`,
          imageUrl: r.imageUrl,
          href: `/restaurants/${r.id}`,
        });
      }

      for (const cat of r.categories) {
        for (const item of cat.items) {
          if (item.name.toLowerCase().includes(q)) {
            matches.push({
              id: `dish-${item.id}`,
              title: item.name,
              kind: 'Dish',
              subtitle: `${r.name} • ₹${(item.pricePaise / 100).toFixed(0)}`,
              imageUrl: item.imageUrl ?? r.imageUrl,
              href: `/restaurants/${r.id}`,
            });
          }
        }
      }
    }
    return matches;
  }, [query, location.area]);

  return (
    <div className="min-h-dvh pb-20">
      <CustomerHeader />

      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 pt-10">
        <div className="liquid-glass flex items-center gap-3 rounded-2xl px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-[var(--text-secondary)]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for restaurants and food"
            aria-label="Search for restaurants and food"
            className="w-full bg-transparent text-base font-medium outline-none placeholder:text-[var(--text-secondary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="rounded-full p-1 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {!query.trim() ? (
          <section>
            <h1 className="text-lg font-extrabold tracking-tight">
              Popular Cuisines
            </h1>
            <div className="mt-4 flex flex-wrap gap-6">
              {POPULAR.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setQuery(p.label)}
                  className="flex flex-col items-center gap-2 cursor-pointer group"
                >
                  <div className="h-20 w-20 overflow-hidden rounded-full border border-black/10 group-hover:scale-105 transition dark:border-white/15">
                    <img
                      src={p.img}
                      alt={p.label}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span className="text-xs font-semibold">{p.label}</span>
                </button>
              ))}
            </div>
          </section>
        ) : results.length === 0 ? (
          <p className="text-sm text-[var(--text-secondary)]">
            No matching restaurants or dishes found for &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <ul className="flex flex-col divide-y divide-black/5 dark:divide-white/10">
            {results.map((res) => (
              <li key={res.id}>
                <Link
                  href={res.href}
                  className="flex items-center justify-between gap-4 rounded-2xl px-3 py-3 transition hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={res.imageUrl}
                      alt={res.title}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover"
                    />
                    <div>
                      <p className="text-sm font-bold">{res.title}</p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {res.kind} • {res.subtitle}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[var(--text-secondary)]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
