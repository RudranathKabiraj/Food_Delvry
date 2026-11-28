'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface ServiceLocation {
  id: string;
  area: string;
  city: string;
  subtitle?: string;
}

export const SERVICE_LOCATIONS: ServiceLocation[] = [
  {
    id: 'indiranagar',
    area: 'Indiranagar',
    city: 'Bengaluru',
    subtitle: '100 Feet Road, Indiranagar, Bengaluru',
  },
  {
    id: 'church-street',
    area: 'Church Street',
    city: 'Bengaluru',
    subtitle: 'Church Street, Ashok Nagar, Bengaluru',
  },
  {
    id: 'koramangala',
    area: 'Koramangala',
    city: 'Bengaluru',
    subtitle: 'Koramangala 4th Block, Bengaluru',
  },
  {
    id: 'mg-road',
    area: 'MG Road',
    city: 'Bengaluru',
    subtitle: 'Mahatma Gandhi Road, Bengaluru',
  },
];

const STORAGE_KEY = 'glassbite_customer_location';
const RECENT_KEY = 'glassbite_recent_locations';

interface LocationContextValue {
  location: ServiceLocation;
  recentLocations: ServiceLocation[];
  setLocation: (next: ServiceLocation) => void;
}

const LocationContext = createContext<LocationContextValue>({
  location: SERVICE_LOCATIONS[0],
  recentLocations: [],
  setLocation: () => undefined,
});

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocationState] = useState<ServiceLocation>(
    SERVICE_LOCATIONS[0],
  );
  const [recentLocations, setRecentLocations] = useState<ServiceLocation[]>([]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        if (saved.startsWith('{')) {
          setLocationState(JSON.parse(saved) as ServiceLocation);
        } else {
          const found = SERVICE_LOCATIONS.find((l) => l.id === saved);
          if (found) setLocationState(found);
        }
      }
      const recentRaw = window.localStorage.getItem(RECENT_KEY);
      if (recentRaw) {
        const parsed = JSON.parse(recentRaw) as ServiceLocation[];
        if (Array.isArray(parsed)) setRecentLocations(parsed);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const setLocation = useCallback((next: ServiceLocation) => {
    setLocationState(next);
    setRecentLocations((prev) => {
      const updated = [
        next,
        ...prev.filter(
          (item) => item.area.toLowerCase() !== next.area.toLowerCase(),
        ),
      ].slice(0, 4);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        window.localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage restrictions
      }
      return updated;
    });
  }, []);

  const value = useMemo(
    () => ({ location, recentLocations, setLocation }),
    [location, recentLocations, setLocation],
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  return useContext(LocationContext);
}
