'use client';

import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CustomerHeader } from '@/components/glass/CustomerHeader';
import { CustomerFooter } from '@/components/glass/CustomerFooter';
import { DEMO_RESTAURANTS } from '@/features/customer/types';
import { useLiveStoreStatus } from '@/features/customer/useLiveStoreStatus';
import { useLiveRatings } from '@/features/customer/useLiveRatings';
import { useLocation } from '@/features/customer/LocationContext';
import { RestaurantCard } from '@/features/customer/RestaurantCard';
import { FloatingCartPill } from '@/features/customer/FloatingCartPill';

const CUISINES = [
  { id: 'All', label: 'All', img: '/images/risotto.jpg' },
  { id: 'Bowls', label: 'Bowls', img: '/images/chicken-bowl.jpg' },
  { id: 'Pizzas', label: 'Pizzas', img: '/images/pizza.jpg' },
  { id: 'South Indian', label: 'Dosas', img: '/images/dosa.jpg' },
];

export default function HomePage() {
  const [cuisine, setCuisine] = useState('All');
  const [pureVegOnly, setPureVegOnly] = useState(false);
  const [fastDelivery, setFastDelivery] = useState(false);
  const [rating46Plus, setRating46Plus] = useState(false);
  const storeStatus = useLiveStoreStatus();
  const { getRestaurantRating } = useLiveRatings();
  const { location } = useLocation();

  const carouselRef = useRef<HTMLDivElement>(null);

  const enrichedRestaurants = useMemo(() => {
    return DEMO_RESTAURANTS.filter(
      (r) => r.area.toLowerCase() === location.area.toLowerCase(),
    )
      .map((r) => {
        const live = storeStatus[r.id];
        const rating = getRestaurantRating(r.id, r.ratingAvg, r.ratingCount);
        return {
          ...r,
          imageUrl: live?.coverImageUrl ?? r.imageUrl,
          ratingAvg: rating.ratingAvg,
          ratingCount: rating.ratingCount,
          isOpen: live?.isOpen ?? true,
          opensAt: live?.opensAt ?? r.opensAt ?? '09:00',
          closesAt: live?.closesAt ?? r.closesAt ?? '23:30',
        };
      })
      .sort((a, b) => Number(a.isOpen === false) - Number(b.isOpen === false));
  }, [storeStatus, getRestaurantRating, location.area]);

  const filteredRestaurants = useMemo(() => {
    return enrichedRestaurants.filter((r) => {
      if (pureVegOnly && !r.isPureVeg) return false;
      if (fastDelivery && r.etaMins > 25) return false;
      if (rating46Plus && r.ratingAvg < 4.6) return false;
      if (cuisine !== 'All' && !r.cuisineTags.includes(cuisine)) return false;
      return true;
    });
  }, [enrichedRestaurants, cuisine, pureVegOnly, fastDelivery, rating46Plus]);

  const scrollCarousel = (dir: number) => {
    carouselRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <CustomerHeader />

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-7 px-4 pt-5 sm:gap-10 sm:px-6 sm:pt-8">
        <section>
          <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">
            What&apos;s on your mind?
          </h2>
          <div className="no-scrollbar mt-4 flex gap-4 overflow-x-auto pb-2 sm:mt-5 sm:gap-6">
            {CUISINES.map((item) => {
              const active = cuisine === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCuisine(item.id)}
                  className="flex shrink-0 flex-col items-center gap-1.5 cursor-pointer group sm:gap-2"
                >
                  <div
                    className={`h-16 w-16 overflow-hidden rounded-full border-2 transition sm:h-24 sm:w-24 ${
                      active
                        ? 'border-[var(--accent)] scale-105 shadow-lg'
                        : 'border-transparent group-hover:scale-105'
                    }`}
                  >
                    <img
                      src={item.img}
                      alt={item.label}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <hr className="border-black/10 dark:border-white/10" />

        <section>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">
              Top restaurants in {location.area}
            </h2>
            <div className="hidden gap-2 sm:flex">
              <button
                type="button"
                onClick={() => scrollCarousel(-1)}
                aria-label="Scroll left"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollCarousel(1)}
                aria-label="Scroll right"
                className="liquid-glass flex h-9 w-9 items-center justify-center rounded-full cursor-pointer"
              >
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            ref={carouselRef}
            className="no-scrollbar mt-4 flex gap-4 overflow-x-auto pb-2 scroll-smooth sm:mt-5 sm:gap-6"
          >
            {enrichedRestaurants.map((r) => (
              <div key={r.id} className="w-[72vw] max-w-72 shrink-0 sm:w-72">
                <RestaurantCard restaurant={r} />
              </div>
            ))}
          </div>
        </section>

        <hr className="border-black/10 dark:border-white/10" />

        <section>
          <h2 className="text-lg font-extrabold tracking-tight sm:text-2xl">
            Restaurants with online food delivery in Bengaluru
          </h2>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            {[
              { label: 'Fast Delivery', active: fastDelivery, toggle: () => setFastDelivery((v) => !v) },
              { label: 'Ratings 4.6+', active: rating46Plus, toggle: () => setRating46Plus((v) => !v) },
              { label: 'Pure Veg', active: pureVegOnly, toggle: () => setPureVegOnly((v) => !v) },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.toggle}
                className={`rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition border ${
                  chip.active
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'liquid-glass border-transparent'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-4">
            {filteredRestaurants.map((restaurant) => (
              <RestaurantCard key={restaurant.id} restaurant={restaurant} />
            ))}
          </div>
        </section>
      </main>

      <CustomerFooter />
      <FloatingCartPill />
    </div>
  );
}
