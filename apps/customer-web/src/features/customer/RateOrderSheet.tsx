'use client';

import { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { GlassSheet, MobileBottomSheet, SpringButton } from '@food-delvry/ui';
import { useLiveRatings } from './useLiveRatings';

export interface RateableDish {
  menuItemId: string;
  name: string;
}

interface RateOrderSheetProps {
  open: boolean;
  onClose: () => void;
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  dishes: RateableDish[];
}

export function RateOrderSheet({
  open,
  onClose,
  orderId,
  restaurantId,
  restaurantName,
  dishes,
}: RateOrderSheetProps) {
  const { submitOrderRating } = useLiveRatings();
  const [isMobile, setIsMobile] = useState(false);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const initial: Record<string, number> = {};
    for (const d of dishes) {
      initial[d.menuItemId] = 5;
    }
    setScores(initial);
    setComment('');
  }, [open, dishes]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await submitOrderRating({
        orderId,
        restaurantId,
        items: dishes.map((d) => ({
          menuItemId: d.menuItemId,
          name: d.name,
          rating: scores[d.menuItemId] ?? 5,
        })),
        comment,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const formBody = (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <p className="text-xs text-[var(--text-secondary)]">
        Order <span className="font-bold text-[var(--text-primary)]">{orderId}</span> from{' '}
        <span className="font-bold text-[var(--text-primary)]">{restaurantName}</span> • Your
        rating updates the live dish &amp; restaurant average immediately.
      </p>

      <div className="space-y-3">
        {dishes.map((dish) => {
          const current = scores[dish.menuItemId] ?? 5;
          return (
            <div
              key={dish.menuItemId}
              className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/5"
            >
              <p className="text-sm font-bold">{dish.name}</p>
              <div className="mt-2 flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= current;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setScores((prev) => ({ ...prev, [dish.menuItemId]: star }))
                      }
                      aria-label={`Rate ${dish.name} ${star} stars`}
                      className={`flex h-9 w-9 items-center justify-center rounded-full cursor-pointer transition active:scale-90 ${
                        active
                          ? 'bg-amber-400/20 text-amber-400'
                          : 'bg-black/5 text-[var(--text-secondary)] dark:bg-white/10'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${active ? 'fill-current' : ''}`} />
                    </button>
                  );
                })}
                <span className="ml-2 text-xs font-extrabold">{current}.0 / 5</span>
              </div>
            </div>
          );
        })}
      </div>

      <textarea
        rows={2}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Optional feedback for the kitchen..."
        className="w-full rounded-2xl bg-black/5 px-3.5 py-2.5 text-sm outline-none placeholder:text-[var(--text-secondary)] dark:bg-white/10"
      />

      <SpringButton type="submit" disabled={saving} className="w-full py-3">
        {saving ? 'Submitting...' : 'Submit Dish Rating'}
      </SpringButton>
    </form>
  );

  if (isMobile) {
    return (
      <MobileBottomSheet open={open} onClose={onClose} title="Rate Your Order">
        {formBody}
      </MobileBottomSheet>
    );
  }

  return (
    <GlassSheet open={open} onClose={onClose} title="Rate Your Order">
      {formBody}
    </GlassSheet>
  );
}
