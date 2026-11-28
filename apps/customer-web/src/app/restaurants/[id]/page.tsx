'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Star, Clock, Lock, Minus, Plus } from 'lucide-react';
import { GlassCard } from '@food-delvry/ui';
import { CustomerHeader } from '@/components/glass/CustomerHeader';
import { DEMO_RESTAURANTS, type MenuItemView } from '@/features/customer/types';
import { useCart } from '@/features/customer/CartContext';
import { MenuItemSheet } from '@/features/customer/MenuItemSheet';
import { FloatingCartPill } from '@/features/customer/FloatingCartPill';
import { useLiveStoreStatus } from '@/features/customer/useLiveStoreStatus';
import { useLiveRatings } from '@/features/customer/useLiveRatings';

interface LiveMenuItem extends MenuItemView {
  discountPct?: number;
}

export default function RestaurantDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const restaurant =
    DEMO_RESTAURANTS.find((r) => r.id === params.id) ?? DEMO_RESTAURANTS[0];
  const { addItem, items: cartItems, updateQuantity } = useCart();
  const storeStatus = useLiveStoreStatus();
  const { getDishRating, getRestaurantRating } = useLiveRatings();
  const isStoreClosed = storeStatus[restaurant.id]?.isOpen === false;
  const liveRestaurantRating = getRestaurantRating(
    restaurant.id,
    restaurant.ratingAvg,
    restaurant.ratingCount,
  );

  const [liveItems, setLiveItems] = useState<LiveMenuItem[] | null>(null);
  const [customizingItem, setCustomizingItem] = useState<MenuItemView | null>(null);

  useEffect(() => {
    const syncMenu = () => {
      if (document.visibilityState === 'hidden') return;
      fetch('/api/menu-items', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d: Record<string, LiveMenuItem[]>) => {
          if (d[restaurant.id]) setLiveItems(d[restaurant.id]);
        })
        .catch(() => undefined);
    };
    syncMenu();
    window.addEventListener('focus', syncMenu);
    document.addEventListener('visibilitychange', syncMenu);
    const id = setInterval(syncMenu, 2000);
    return () => {
      window.removeEventListener('focus', syncMenu);
      document.removeEventListener('visibilitychange', syncMenu);
      clearInterval(id);
    };
  }, [restaurant.id]);

  const categories = liveItems
    ? [{ id: 'live-menu', name: 'Menu', items: liveItems }]
    : restaurant.categories;

  return (
    <div className="min-h-dvh pb-28">
      <CustomerHeader />

      <main className="mx-auto flex max-w-4xl flex-col gap-6 px-4 pt-6 sm:px-6">
        <Link
          href="/"
          className="inline-flex w-fit items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Restaurants
        </Link>

        {isStoreClosed && (
          <div className="liquid-glass flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-amber-500">
            <Lock className="h-4 w-4" />
            This restaurant is currently closed and not accepting orders.
          </div>
        )}

        {/* Facebook-Style Shop Cover Photo Banner */}
        <div className="liquid-glass relative h-44 w-full overflow-hidden rounded-3xl sm:h-60">
          <img
            src={storeStatus[restaurant.id]?.coverImageUrl ?? restaurant.imageUrl}
            alt={restaurant.name}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          <div className="absolute inset-x-5 bottom-4 flex items-end justify-between gap-3 text-white">
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                {restaurant.name}
              </h1>
              <p className="mt-0.5 text-xs text-white/85 sm:text-sm">
                {restaurant.cuisineTags.join(', ')} • {restaurant.area}
              </p>
            </div>
          </div>
        </div>

        <GlassCard>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-[var(--text-secondary)]">
              {restaurant.address}
            </p>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-white">
                <Star className="h-3.5 w-3.5 fill-current" />
                {liveRestaurantRating.ratingAvg.toFixed(1)} ({liveRestaurantRating.ratingCount}
                {liveRestaurantRating.isLive ? '' : '+'})
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-black/5 px-3 py-1 dark:bg-white/10">
                <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                {restaurant.etaMins} mins
              </span>
            </div>
          </div>
        </GlassCard>

        {categories.map((cat) => (
          <section key={cat.id} className="flex flex-col gap-4">
            <h2 className="text-lg font-extrabold">{cat.name}</h2>
            <div className="flex flex-col divide-y divide-black/10 dark:divide-white/10">
              {cat.items.map((item: LiveMenuItem) => {
                const discountPct = item.discountPct ?? 0;
                const finalPaise = Math.round(
                  item.pricePaise * (1 - discountPct / 100),
                );
                const unavailable = !item.isAvailable || isStoreClosed;
                const dishRating = getDishRating(item.id);
                const matchingLines = cartItems.filter(
                  (c) => c.menuItemId === item.id,
                );
                const itemQty = matchingLines.reduce(
                  (sum, c) => sum + c.quantity,
                  0,
                );
                const latestLine = matchingLines[matchingLines.length - 1];

                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-4 py-5 sm:gap-6 ${
                      unavailable ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-sm border-2 ${
                            item.isVeg ? 'border-emerald-600' : 'border-red-600'
                          }`}
                        />
                        {dishRating ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              dishRating.ratingAvg >= 4
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : dishRating.ratingAvg >= 3
                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                  : 'bg-red-500/15 text-red-600 dark:text-red-400'
                            }`}
                          >
                            <Star className="h-3 w-3 fill-current" />
                            {dishRating.ratingAvg.toFixed(1)} ({dishRating.ratingCount})
                          </span>
                        ) : (
                          <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] dark:bg-white/10">
                            New • Unrated
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-base font-bold">{item.name}</h3>
                      <div className="mt-0.5 flex items-center gap-2 text-sm font-bold">
                        <span>₹{(finalPaise / 100).toFixed(0)}</span>
                        {discountPct > 0 && (
                          <>
                            <span className="text-xs font-normal line-through text-[var(--text-secondary)]">
                              ₹{(item.pricePaise / 100).toFixed(0)}
                            </span>
                            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              {discountPct}% OFF
                            </span>
                          </>
                        )}
                      </div>
                      {item.description && (
                        <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {item.description}
                        </p>
                      )}
                      {!item.isAvailable && (
                        <p className="mt-1 text-xs font-semibold text-red-500">
                          Currently Unavailable
                        </p>
                      )}
                    </div>

                    <div className="relative h-28 w-32 shrink-0 sm:h-32 sm:w-36">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className={`h-full w-full rounded-2xl object-cover shadow-md ${
                            unavailable ? 'grayscale' : ''
                          }`}
                        />
                      ) : (
                        <div className="liquid-glass flex h-full w-full items-center justify-center rounded-2xl text-xs text-[var(--text-secondary)]">
                          Dish
                        </div>
                      )}
                      {itemQty > 0 && latestLine && !unavailable ? (
                        <div className="absolute -bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-600 px-2 py-1 text-xs font-extrabold text-white shadow-lg">
                          <button
                            type="button"
                            onClick={() => updateQuantity(latestLine.key, -1)}
                            aria-label={`Remove one ${item.name}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-black/15 active:scale-90 cursor-pointer"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-4 text-center tabular-nums">
                            {itemQty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(latestLine.key, 1)}
                            aria-label={`Add one more ${item.name}`}
                            className="flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-black/15 active:scale-90 cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={unavailable}
                          onClick={() =>
                            setCustomizingItem({ ...item, pricePaise: finalPaise })
                          }
                          className={`absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border px-6 py-1.5 text-xs font-extrabold uppercase tracking-wider shadow-lg backdrop-blur-md transition duration-150 ${
                            unavailable
                              ? 'cursor-not-allowed border-black/10 bg-black/40 text-[var(--text-secondary)] dark:border-white/10'
                              : 'cursor-pointer border-black/10 bg-white/95 text-emerald-600 hover:bg-white hover:shadow-xl active:scale-95 dark:border-white/15 dark:bg-[#1c1c1e]/95 dark:text-emerald-400 dark:hover:bg-[#2c2c2e]'
                          }`}
                        >
                          {unavailable ? 'N/A' : 'ADD'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <MenuItemSheet
          item={customizingItem}
          onClose={() => setCustomizingItem(null)}
          onConfirm={(variant, addons) => {
            if (!customizingItem) return;
            addItem({
              restaurantId: restaurant.id,
              restaurantName: restaurant.name,
              item: customizingItem,
              variant,
              addons,
            });
          }}
        />
      </main>

      <FloatingCartPill />
    </div>
  );
}
