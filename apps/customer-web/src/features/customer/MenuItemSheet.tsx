'use client';

import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { GlassSheet, MobileBottomSheet, SpringButton } from '@food-delvry/ui';
import type { DishAddon, DishVariant, MenuItemView } from './types';

interface MenuItemSheetProps {
  item: MenuItemView | null;
  onClose: () => void;
  onConfirm: (variant?: DishVariant, addons?: DishAddon[]) => void;
}

export function MenuItemSheet({ item, onClose, onConfirm }: MenuItemSheetProps) {
  const variants = item?.variantsJson ?? [];
  const addons = item?.addonsJson ?? [];

  const [isMobile, setIsMobile] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    setSelectedVariantId(variants[0]?.id ?? '');
    setSelectedAddons([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  if (!item) return null;

  const activeVariant = variants.find((v) => v.id === selectedVariantId);
  const activeAddons = addons.filter((a) => selectedAddons.includes(a.id));
  const totalPaise =
    item.pricePaise +
    (activeVariant?.pricePaise ?? 0) +
    activeAddons.reduce((s, a) => s + a.pricePaise, 0);

  const toggleAddon = (id: string) => {
    setSelectedAddons((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const body = (
    <div className="flex flex-col gap-4">
      {/* Dish Subheader */}
      <div className="flex items-center justify-between gap-2 border-b border-black/8 pb-3 dark:border-white/10">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-3.5 w-3.5 shrink-0 rounded-sm border-2 ${
              item.isVeg ? 'border-emerald-500' : 'border-red-500'
            }`}
          />
          <p className="truncate text-sm font-bold">{item.name}</p>
        </div>
        <span className="shrink-0 text-xs font-extrabold text-[var(--text-secondary)]">
          ₹{(item.pricePaise / 100).toFixed(0)}
        </span>
      </div>

      {/* Grouped Portion Size Radio Card */}
      {variants.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Choose Portion Size
          </h2>
          <div className="divide-y divide-black/5 rounded-2xl border border-black/8 bg-black/5 dark:divide-white/10 dark:border-white/10 dark:bg-white/5">
            {variants.map((v) => {
              const selected = v.id === selectedVariantId;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSelectedVariantId(v.id)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold cursor-pointer transition hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <span>{v.name}</span>
                  <span className="inline-flex items-center gap-3">
                    <span className="text-xs text-[var(--text-secondary)]">
                      {v.pricePaise > 0 ? `+₹${v.pricePaise / 100}` : 'Included'}
                    </span>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                        selected
                          ? 'border-[var(--accent)]'
                          : 'border-black/25 dark:border-white/30'
                      }`}
                    >
                      {selected && (
                        <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Grouped Add-Ons Checkbox Card */}
      {addons.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Add-ons (Optional)
          </h2>
          <div className="divide-y divide-black/5 rounded-2xl border border-black/8 bg-black/5 dark:divide-white/10 dark:border-white/10 dark:bg-white/5">
            {addons.map((a) => {
              const checked = selectedAddons.includes(a.id);
              return (
                <button
                  key={a.id}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleAddon(a.id)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold cursor-pointer transition hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <span>{a.name}</span>
                  <span className="inline-flex items-center gap-3">
                    <span className="text-xs text-[var(--text-secondary)]">
                      +₹{a.pricePaise / 100}
                    </span>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-md border-2 transition ${
                        checked
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                          : 'border-black/25 dark:border-white/30'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Clean Footer Bar */}
      <div className="mt-1 flex items-center justify-between gap-4 border-t border-black/8 pt-4 dark:border-white/10">
        <div>
          <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
            Item Total
          </p>
          <p className="text-base font-extrabold tabular-nums">
            ₹{(totalPaise / 100).toFixed(2)}
          </p>
        </div>
        <SpringButton
          onClick={() => {
            onConfirm(activeVariant, activeAddons);
            onClose();
          }}
          className="px-7 py-2.5"
        >
          Add Item
        </SpringButton>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <MobileBottomSheet
        open={Boolean(item)}
        onClose={onClose}
        title="Customise as per your taste"
      >
        {body}
      </MobileBottomSheet>
    );
  }

  return (
    <GlassSheet
      open={Boolean(item)}
      onClose={onClose}
      title="Customise as per your taste"
    >
      {body}
    </GlassSheet>
  );
}
