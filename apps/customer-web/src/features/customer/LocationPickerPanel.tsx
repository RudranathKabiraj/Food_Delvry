'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Check,
  History,
  Loader2,
  LocateFixed,
  MapPin,
  Search,
  X,
} from 'lucide-react';
import { MobileBottomSheet } from '@food-delvry/ui';
import {
  SERVICE_LOCATIONS,
  useLocation,
  type ServiceLocation,
} from './LocationContext';
import type { GeocodeSuggestion } from '@/app/api/geocode/route';

interface LocationPickerPanelProps {
  open: boolean;
  onClose: () => void;
}

export function LocationPickerPanel({
  open,
  onClose,
}: LocationPickerPanelProps) {
  const { location, recentLocations, setLocation } = useLocation();
  const [isMobile, setIsMobile] = useState(false);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<GeocodeSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [detectingGps, setDetectingGps] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setSuggestions([]);
      setGpsError(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((r) => r.json())
        .then((d: { suggestions?: GeocodeSuggestion[] }) => {
          setSuggestions(Array.isArray(d.suggestions) ? d.suggestions : []);
        })
        .catch(() => undefined)
        .finally(() => setSearching(false));
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const selectAndClose = (loc: ServiceLocation) => {
    setLocation(loc);
    onClose();
  };

  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      setGpsError('Location services are not supported by this browser.');
      return;
    }
    setGpsError(null);
    setDetectingGps(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `/api/geocode?lat=${pos.coords.latitude}&lng=${pos.coords.longitude}`,
          );
          const data = (await res.json()) as { location?: ServiceLocation };
          if (data.location) {
            selectAndClose(data.location);
          }
        } catch {
          setGpsError('Could not resolve your street address. Try searching.');
        } finally {
          setDetectingGps(false);
        }
      },
      () => {
        setDetectingGps(false);
        setGpsError('Location permission denied. Search your area below.');
      },
      { enableHighAccuracy: false, timeout: 7000 },
    );
  };

  const content = (
    <div className="flex flex-col gap-4">
      {/* Live Search Box */}
      <div className="flex items-center gap-2 rounded-2xl border border-black/10 bg-black/5 px-3.5 py-2.5 dark:border-white/15 dark:bg-white/10">
        <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search for area, street name..."
          aria-label="Search for area or street name"
          autoFocus={!isMobile}
          className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--text-secondary)]"
        />
        {searching && (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
        )}
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="shrink-0 text-xs font-bold text-[var(--accent)] cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>

      {/* Live Autocomplete Results */}
      {query.trim().length >= 2 ? (
        <div className="flex flex-col divide-y divide-black/5 dark:divide-white/10">
          {suggestions.length === 0 && !searching ? (
            <p className="py-6 text-center text-xs text-[var(--text-secondary)]">
              No matching areas found.
            </p>
          ) : (
            suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  selectAndClose({
                    id: s.id,
                    area: s.area,
                    city: s.city,
                    subtitle: s.subtitle,
                  })
                }
                className="flex items-start gap-3 py-3 text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 rounded-xl px-2 transition"
              >
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{s.area}</p>
                  <p className="line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {s.subtitle}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        <>
          {/* Detect Current Location (GPS) */}
          <button
            type="button"
            onClick={handleDetectGps}
            disabled={detectingGps}
            className="flex w-full items-center gap-3 rounded-2xl border border-black/10 bg-black/5 px-4 py-3 text-left cursor-pointer transition hover:border-[var(--accent)]/40 active:scale-[0.99] dark:border-white/12 dark:bg-white/5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)]/15 text-[var(--accent)]">
              {detectingGps ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LocateFixed className="h-4 w-4" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold">
                {detectingGps ? 'Detecting your location...' : 'Get current location'}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">Using GPS</p>
            </div>
          </button>

          {gpsError && (
            <p className="text-xs font-medium text-amber-500">{gpsError}</p>
          )}

          {/* Recent Searches */}
          {recentLocations.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Recent Searches
              </p>
              <div className="rounded-2xl border border-black/8 dark:border-white/10 divide-y divide-black/5 dark:divide-white/10">
                {recentLocations.map((rec) => (
                  <button
                    key={rec.id + rec.area}
                    type="button"
                    onClick={() => selectAndClose(rec)}
                    className="flex w-full items-center gap-3 px-3.5 py-3 text-left cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 transition"
                  >
                    <History className="h-4 w-4 shrink-0 text-[var(--text-secondary)]" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{rec.area}</p>
                      <p className="truncate text-xs text-[var(--text-secondary)]">
                        {rec.subtitle ?? rec.city}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Popular Service Areas */}
          <div className="flex flex-col gap-1.5">
            <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Popular Delivery Areas
            </p>
            <div className="space-y-1">
              {SERVICE_LOCATIONS.map((loc) => {
                const active =
                  loc.area.toLowerCase() === location.area.toLowerCase();
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => selectAndClose(loc)}
                    className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-xs font-semibold cursor-pointer transition ${
                      active
                        ? 'bg-[var(--accent)] text-white'
                        : 'hover:bg-black/5 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {loc.area}{' '}
                        <span
                          className={
                            active
                              ? 'text-white/80 font-normal'
                              : 'text-[var(--text-secondary)] font-normal'
                          }
                        >
                          • {loc.city}
                        </span>
                      </span>
                    </span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );

  if (isMobile) {
    return (
      <MobileBottomSheet
        open={open}
        onClose={onClose}
        title="Select Delivery Location"
      >
        {content}
      </MobileBottomSheet>
    );
  }

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[9999] flex">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.08 : 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-sm"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Select Delivery Location"
            initial={prefersReduced ? { opacity: 0 } : { x: '-100%' }}
            animate={prefersReduced ? { opacity: 1 } : { x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { x: '-100%' }}
            transition={{
              duration: prefersReduced ? 0.08 : 0.28,
              ease: [0.32, 0.72, 0, 1],
            }}
            className="relative z-10 flex h-full w-full max-w-md flex-col gap-5 overflow-y-auto border-r border-black/10 bg-white/95 p-6 shadow-2xl backdrop-blur-2xl dark:border-white/12 dark:bg-[#1c1c1e]/95"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold tracking-tight">
                Delivery Location
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close location picker"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-black/8 hover:bg-black/14 dark:bg-white/12 dark:hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {content}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
