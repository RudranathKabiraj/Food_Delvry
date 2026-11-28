'use client';

import { MapPin, Search, Leaf, Zap } from 'lucide-react';

interface LocationSearchBarProps {
  addressLabel: string;
  search: string;
  onSearchChange: (val: string) => void;
  pureVegOnly: boolean;
  onTogglePureVeg: () => void;
  fastDelivery: boolean;
  onToggleFastDelivery: () => void;
}

export function LocationSearchBar({
  addressLabel,
  search,
  onSearchChange,
  pureVegOnly,
  onTogglePureVeg,
  fastDelivery,
  onToggleFastDelivery,
}: LocationSearchBarProps) {
  return (
    <div className="liquid-glass flex flex-col gap-3 rounded-3xl p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 rounded-full bg-black/5 px-3.5 py-2 text-xs font-semibold dark:bg-white/10">
          <MapPin className="h-4 w-4 text-[var(--accent)]" />
          <span>{addressLabel}</span>
        </div>

        <label className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search restaurants or cuisines..."
            aria-label="Search restaurants or cuisines"
            className="w-full rounded-full bg-black/5 py-2 pl-10 pr-4 text-sm outline-none placeholder:text-[var(--text-secondary)] focus:ring-2 focus:ring-[var(--accent)] dark:bg-white/10"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onTogglePureVeg}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
            pureVegOnly
              ? 'bg-emerald-600 text-white'
              : 'bg-black/5 text-[var(--text-primary)] dark:bg-white/10'
          }`}
        >
          <Leaf className="h-3.5 w-3.5" />
          Pure Veg
        </button>

        <button
          type="button"
          onClick={onToggleFastDelivery}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
            fastDelivery
              ? 'bg-[var(--accent)] text-white'
              : 'bg-black/5 text-[var(--text-primary)] dark:bg-white/10'
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          Under 25 mins
        </button>
      </div>
    </div>
  );
}
