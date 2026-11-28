'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Clock } from 'lucide-react';
import { MobileBottomSheet } from '@food-delvry/ui';

const TIME_SLOTS: { value: string; label: string }[] = Array.from(
  { length: 48 },
  (_, i) => {
    const totalMins = i * 30;
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    const value = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    const label = `${h12}:${String(m).padStart(2, '0')} ${period}`;
    return { value, label };
  },
);

interface TimeSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function TimeSelect({ label, value, onChange }: TimeSelectProps) {
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!open || isMobile) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, isMobile]);

  const activeLabel =
    TIME_SLOTS.find((s) => s.value === value)?.label ?? value;

  const slotButtons = TIME_SLOTS.map((slot) => {
    const active = slot.value === value;
    return (
      <button
        key={slot.value}
        type="button"
        role="option"
        aria-selected={active}
        onClick={() => {
          onChange(slot.value);
          setOpen(false);
        }}
        className={`flex w-full items-center justify-between rounded-2xl sm:rounded-xl px-4 py-3 sm:px-2.5 sm:py-1.5 text-sm sm:text-xs font-semibold cursor-pointer transition ${
          active
            ? 'bg-[var(--accent)] text-white'
            : 'text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
        }`}
      >
        <span>{slot.label}</span>
        {active && <Check className="h-4 w-4 sm:h-3 sm:w-3" />}
      </button>
    );
  });

  return (
    <div ref={ref} className="relative inline-flex items-center gap-1.5">
      <span className="text-xs text-[var(--text-secondary)]">{label}:</span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer hover:opacity-90"
      >
        <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>{activeLabel}</span>
        <ChevronDown className="h-3 w-3 text-[var(--text-secondary)]" />
      </button>

      {isMobile ? (
        <MobileBottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title={`${label} Time`}
        >
          <div role="listbox" aria-label={`${label} time`} className="space-y-1">
            {slotButtons}
          </div>
        </MobileBottomSheet>
      ) : (
        open && (
          <div
            role="listbox"
            aria-label={`${label} time`}
            className="liquid-glass absolute left-0 top-full z-50 mt-2 max-h-56 w-36 overflow-y-auto rounded-2xl p-1.5 shadow-2xl"
          >
            {slotButtons}
          </div>
        )
      )}
    </div>
  );
}
