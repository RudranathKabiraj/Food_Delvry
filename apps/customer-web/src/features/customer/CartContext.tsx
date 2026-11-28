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
import { calculateOrderQuote, type OrderQuoteResult } from '@food-delvry/shared';
import type { DishAddon, DishVariant, MenuItemView } from './types';

export interface CartLine {
  key: string;
  menuItemId: string;
  name: string;
  unitPricePaise: number;
  addonsTotalPaise: number;
  quantity: number;
  variantName?: string;
  addonNames: string[];
}

interface CartContextValue {
  restaurantId: string | null;
  restaurantName: string | null;
  items: CartLine[];
  itemCount: number;
  quote: OrderQuoteResult | null;
  addItem: (params: {
    restaurantId: string;
    restaurantName: string;
    item: MenuItemView;
    variant?: DishVariant;
    addons?: DishAddon[];
  }) => void;
  updateQuantity: (key: string, delta: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);
const CART_STORAGE_KEY = 'glassbite_cart_v1';

export function CartProvider({ children }: { children: ReactNode }) {
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState<string | null>(null);
  const [items, setItems] = useState<CartLine[]>([]);

  useEffect(() => {
    const load = () => {
      try {
        const raw = window.localStorage.getItem(CART_STORAGE_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw) as {
          restaurantId: string | null;
          restaurantName: string | null;
          items: CartLine[];
        };
        setRestaurantId(parsed.restaurantId);
        setRestaurantName(parsed.restaurantName);
        setItems(parsed.items ?? []);
      } catch {
        // Ignore corrupt storage
      }
    };
    load();
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_STORAGE_KEY) load();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify({ restaurantId, restaurantName, items }),
      );
    } catch {
      // Ignore storage quota
    }
  }, [restaurantId, restaurantName, items]);

  const addItem = useCallback(
    (params: {
      restaurantId: string;
      restaurantName: string;
      item: MenuItemView;
      variant?: DishVariant;
      addons?: DishAddon[];
    }) => {
      const addons = params.addons ?? [];
      const addonKey = addons
        .map((a) => a.id)
        .sort()
        .join(',');
      const lineKey = `${params.item.id}:${params.variant?.id ?? 'base'}:${addonKey}`;
      const unitPricePaise =
        params.item.pricePaise + (params.variant?.pricePaise ?? 0);
      const addonsTotalPaise = addons.reduce((s, a) => s + a.pricePaise, 0);

      setItems((prev) => {
        const isDifferentStore =
          restaurantId !== null && restaurantId !== params.restaurantId;
        const base = isDifferentStore ? [] : prev;
        const existing = base.find((l) => l.key === lineKey);
        if (existing) {
          return base.map((l) =>
            l.key === lineKey ? { ...l, quantity: l.quantity + 1 } : l,
          );
        }
        return [
          ...base,
          {
            key: lineKey,
            menuItemId: params.item.id,
            name: params.item.name,
            unitPricePaise,
            addonsTotalPaise,
            quantity: 1,
            variantName: params.variant?.name,
            addonNames: addons.map((a) => a.name),
          },
        ];
      });
      setRestaurantId(params.restaurantId);
      setRestaurantName(params.restaurantName);
    },
    [restaurantId],
  );

  const updateQuantity = useCallback((key: string, delta: number) => {
    setItems((prev) => {
      const next = prev
        .map((l) =>
          l.key === key ? { ...l, quantity: l.quantity + delta } : l,
        )
        .filter((l) => l.quantity > 0);
      if (next.length === 0) {
        setRestaurantId(null);
        setRestaurantName(null);
      }
      return next;
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setRestaurantId(null);
    setRestaurantName(null);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((s, l) => s + l.quantity, 0),
    [items],
  );

  const quote = useMemo(() => {
    if (items.length === 0) return null;
    return calculateOrderQuote({
      items,
      deliveryFeePaise: 3000,
      platformFeePaise: 500,
      packagingFeePaise: 1500,
    });
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        restaurantId,
        restaurantName,
        items,
        itemCount,
        quote,
        addItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
