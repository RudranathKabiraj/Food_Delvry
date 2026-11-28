'use client';

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { PartnerMobileDock, type PartnerDockTab } from './PartnerMobileDock';

interface PartnerNavContextValue {
  tab: PartnerDockTab;
  setTab: (tab: PartnerDockTab) => void;
  incomingCount: number;
  setIncomingCount: (count: number) => void;
  readyCount: number;
  setReadyCount: (count: number) => void;
}

const PartnerNavContext = createContext<PartnerNavContextValue>({
  tab: 'orders',
  setTab: () => undefined,
  incomingCount: 0,
  setIncomingCount: () => undefined,
  readyCount: 0,
  setReadyCount: () => undefined,
});

export function PartnerNavProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<PartnerDockTab>('orders');
  const [incomingCount, setIncomingCount] = useState(0);
  const [readyCount, setReadyCount] = useState(0);

  const value = useMemo(
    () => ({
      tab,
      setTab,
      incomingCount,
      setIncomingCount,
      readyCount,
      setReadyCount,
    }),
    [tab, incomingCount, readyCount],
  );

  return (
    <PartnerNavContext.Provider value={value}>
      {children}
      <PartnerMobileDock />
    </PartnerNavContext.Provider>
  );
}

export function usePartnerNav() {
  return useContext(PartnerNavContext);
}
