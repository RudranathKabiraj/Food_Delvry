'use client';

import { useCallback, useEffect, useState } from 'react';
import type {
  RatingAggregate,
  RatingsState,
} from '@/app/api/ratings/route';

const EMPTY_STATE: RatingsState = {
  dishes: {},
  restaurants: {},
  reviews: [],
};

export function useLiveRatings() {
  const [state, setState] = useState<RatingsState>(EMPTY_STATE);

  const refresh = useCallback(() => {
    fetch('/api/ratings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data: RatingsState) => {
        if (data && data.dishes && data.restaurants) {
          setState(data);
        }
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    refresh();
    const onUpdated = () => refresh();
    window.addEventListener('glassbite:ratings-updated', onUpdated);
    const timer = setInterval(refresh, 4000);
    return () => {
      window.removeEventListener('glassbite:ratings-updated', onUpdated);
      clearInterval(timer);
    };
  }, [refresh]);

  const getDishRating = useCallback(
    (menuItemId: string): RatingAggregate | null => {
      return state.dishes[menuItemId] ?? null;
    },
    [state.dishes],
  );

  const getRestaurantRating = useCallback(
    (
      restaurantId: string,
      fallbackAvg: number,
      fallbackCount: number,
    ): { ratingAvg: number; ratingCount: number; isLive: boolean } => {
      const live = state.restaurants[restaurantId];
      if (live && live.ratingCount > 0) {
        return {
          ratingAvg: live.ratingAvg,
          ratingCount: live.ratingCount,
          isLive: true,
        };
      }
      return {
        ratingAvg: fallbackAvg,
        ratingCount: fallbackCount,
        isLive: false,
      };
    },
    [state.restaurants],
  );

  const submitOrderRating = useCallback(
    async (payload: {
      orderId: string;
      restaurantId: string;
      items: { menuItemId: string; name: string; rating: number }[];
      deliveryRating?: number;
      comment?: string;
    }) => {
      const res = await fetch('/api/ratings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'submit', ...payload }),
      });
      const next = (await res.json()) as RatingsState;
      if (next && next.dishes) {
        setState(next);
        window.dispatchEvent(new Event('glassbite:ratings-updated'));
      }
      return next;
    },
    [],
  );

  const hasRatedOrder = useCallback(
    (orderId: string) => state.reviews.some((r) => r.orderId === orderId),
    [state.reviews],
  );

  return {
    ratings: state,
    getDishRating,
    getRestaurantRating,
    submitOrderRating,
    hasRatedOrder,
  };
}
