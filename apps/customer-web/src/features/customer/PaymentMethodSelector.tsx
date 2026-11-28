'use client';

import { CreditCard, Banknote } from 'lucide-react';
import type { PaymentMethod } from '@food-delvry/shared';
import { GlassCard } from '@/components/glass/GlassCard';

interface PaymentMethodSelectorProps {
  selected: PaymentMethod;
  onSelect: (method: PaymentMethod) => void;
  codEligible: boolean;
}

export function PaymentMethodSelector({
  selected,
  onSelect,
  codEligible,
}: PaymentMethodSelectorProps) {
  return (
    <GlassCard className="flex flex-col gap-3">
      <h2 className="text-base font-bold">Payment Method</h2>

      <button
        type="button"
        onClick={() => onSelect('RAZORPAY')}
        className={`flex items-center justify-between rounded-2xl border p-3.5 text-left cursor-pointer transition ${
          selected === 'RAZORPAY'
            ? 'border-[var(--accent)] bg-[var(--accent)]/10'
            : 'border-black/10 dark:border-white/15'
        }`}
      >
        <div className="flex items-center gap-3">
          <CreditCard className="h-5 w-5 text-[var(--accent)]" />
          <div>
            <p className="text-sm font-semibold">Razorpay (UPI, Cards, Wallets)</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Instant refund if restaurant rejects
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-[var(--accent)]">
          {selected === 'RAZORPAY' ? 'Selected' : 'Select'}
        </span>
      </button>

      <button
        type="button"
        disabled={!codEligible}
        onClick={() => onSelect('COD')}
        className={`flex items-center justify-between rounded-2xl border p-3.5 text-left transition ${
          !codEligible
            ? 'cursor-not-allowed opacity-50 border-black/10 dark:border-white/10'
            : selected === 'COD'
              ? 'cursor-pointer border-[var(--accent)] bg-[var(--accent)]/10'
              : 'cursor-pointer border-black/10 dark:border-white/15'
        }`}
      >
        <div className="flex items-center gap-3">
          <Banknote className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold">Cash on Delivery (COD)</p>
            <p className="text-xs text-[var(--text-secondary)]">
              {codEligible
                ? 'Pay cash or UPI to rider at doorstep'
                : 'Available for orders up to ₹2,000'}
            </p>
          </div>
        </div>
        {codEligible && (
          <span className="text-xs font-bold text-[var(--accent)]">
            {selected === 'COD' ? 'Selected' : 'Select'}
          </span>
        )}
      </button>
    </GlassCard>
  );
}
