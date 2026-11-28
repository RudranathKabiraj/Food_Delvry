'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Clock, Lock, Star } from 'lucide-react';
import type { RestaurantSummary } from './types';
import { getStoreTimingInfo } from './store-hours.util';

export function RestaurantCard({ restaurant }: { restaurant: RestaurantSummary }) {
  const closed = restaurant.isOpen === false;
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  const timing = getStoreTimingInfo(restaurant.opensAt, restaurant.closesAt);

  return (
    <Link
      href={`/restaurants/${restaurant.id}`}
      className={`group block transition-transform duration-200 ${
        closed ? 'opacity-80' : 'hover:scale-[0.98]'
      }`}
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-black/10 shadow-sm">
        <img
          src={restaurant.imageUrl}
          alt={restaurant.name}
          className={`h-full w-full object-cover transition-transform duration-300 ${
            closed ? 'grayscale brightness-75' : 'group-hover:scale-105'
          }`}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
        {closed ? (
          <span className="liquid-glass absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold tracking-wider text-white">
            <Lock className="h-3 w-3" />
            CLOSED
          </span>
        ) : (
          <>
            {timing.closingSoonLabel && (
              <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-amber-300 shadow-sm backdrop-blur-md">
                <Clock className="h-3 w-3 text-amber-400" />
                {timing.closingSoonLabel}
              </span>
            )}
            {restaurant.offerLabel && (
              <span className="absolute bottom-2.5 left-3 text-base font-extrabold tracking-tight text-white drop-shadow">
                {restaurant.offerLabel}
              </span>
            )}
          </>
        )}
      </div>

      <div className="mt-3 px-1">
        <h3 className="truncate text-lg font-bold tracking-tight">
          {restaurant.name}
        </h3>
        <div className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold">
          <span
            className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-white ${
              closed ? 'bg-neutral-500' : 'bg-emerald-600'
            }`}
          >
            <Star className="h-3 w-3 fill-current" />
          </span>
          <span>{restaurant.ratingAvg.toFixed(1)}</span>
          <span>•</span>
          <span>{closed ? timing.opensAtLabel : `${restaurant.etaMins} mins`}</span>
        </div>
        <p className="mt-0.5 truncate text-sm text-[var(--text-secondary)]">
          {restaurant.cuisineTags.join(', ')}
        </p>
        <p className="truncate text-sm text-[var(--text-secondary)]">
          {restaurant.area}
        </p>
      </div>
    </Link>
  );
}
