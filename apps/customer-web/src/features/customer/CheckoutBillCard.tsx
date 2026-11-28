'use client';

import { useState } from 'react';
import { Tag } from 'lucide-react';
import type { OrderQuoteResult } from '@food-delvry/shared';
import { GlassCard } from '@/components/glass/GlassCard';
import { SpringButton } from '@/components/glass/SpringButton';

interface CheckoutBillCardProps {
  quote: OrderQuoteResult;
  couponCode: string;
  onApplyCoupon: (code: string) => void;
}

export function CheckoutBillCard({
  quote,
  couponCode,
  onApplyCoupon,
}: CheckoutBillCardProps) {
  const [draft, setDraft] = useState(couponCode);

  const row = (label: string, paise: number, highlight?: boolean) => (
    <div
      className={`flex items-center justify-between text-sm ${
        highlight ? 'text-emerald-600 dark:text-emerald-400 font-medium' : ''
      }`}
    >
      <span className="text-[var(--text-secondary)]">{label}</span>
      <span>
        {paise < 0 ? '-' : ''}₹{(Math.abs(paise) / 100).toFixed(2)}
      </span>
    </div>
  );

  return (
    <GlassCard className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Tag className="h-4 w-4 text-[var(--accent)]" />
        <h2 className="text-base font-bold">Apply Coupon & Bill Details</h2>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onApplyCoupon(draft.trim().toUpperCase());
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Try WELCOME50"
          aria-label="Coupon code"
          className="flex-1 rounded-full bg-black/5 px-4 py-2 text-sm uppercase outline-none focus:ring-2 focus:ring-[var(--accent)] dark:bg-white/10"
        />
        <SpringButton type="submit" variant="glass">
          Apply
        </SpringButton>
      </form>

      <div className="flex flex-col gap-2 border-t border-black/5 pt-3 dark:border-white/10">
        {row('Item Total', quote.subtotalPaise)}
        {row('Delivery Fee', quote.deliveryFeePaise)}
        {row('Platform Fee', quote.platformFeePaise)}
        {row('Packaging Fee', quote.packagingFeePaise)}
        {row('GST & Restaurant Charges', quote.taxPaise)}
        {quote.discountPaise > 0 &&
          row('Coupon Discount', -quote.discountPaise, true)}
      </div>

      <div className="flex items-center justify-between border-t border-black/10 pt-3 text-base font-bold dark:border-white/15">
        <span>To Pay</span>
        <span>₹{(quote.totalPaise / 100).toFixed(2)}</span>
      </div>
    </GlassCard>
  );
}
