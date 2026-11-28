'use client';

import { useEffect, useState } from 'react';

export interface StoreRuntimeState {
  isOpen: boolean;
  opensAt?: string;
  closesAt?: string;
  coverImageUrl?: string;
}

export type StoreStatusMap = Record<string, StoreRuntimeState | boolean>;

/**
 * Keeps restaurant open/closed state and hours fresh across tab switches,
 * window focus, and periodic background sync without manual refreshes.
 */
export function useLiveStoreStatus(): Record<string, StoreRuntimeState> {
  const [storeStatus, setStoreStatus] = useState<Record<string, StoreRuntimeState>>({});

  useEffect(() => {
    const sync = () => {
      if (document.visibilityState === 'hidden') return;
      fetch('/api/store-status', { cache: 'no-store' })
        .then((r) => r.json())
        .then((raw: StoreStatusMap) => {
          const normalized: Record<string, StoreRuntimeState> = {};
          for (const [id, val] of Object.entries(raw)) {
            normalized[id] =
              typeof val === 'boolean' ? { isOpen: val } : val;
          }
          setStoreStatus(normalized);
        })
        .catch(() => undefined);
    };

    sync();
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', sync);
    const id = setInterval(sync, 2000);

    return () => {
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', sync);
      clearInterval(id);
    };
  }, []);

  return storeStatus;
}
