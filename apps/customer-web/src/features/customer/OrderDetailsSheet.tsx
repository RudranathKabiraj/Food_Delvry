'use client';

import { useEffect, useState } from 'react';
import { Receipt } from 'lucide-react';
import { GlassSheet, MobileBottomSheet } from '@food-delvry/ui';

export interface OrderBillDetails {
  orderNumber: string;
  restaurantName: string;
  itemsSummary: string;
  totalPaise: number;
  paymentMethod?: string;
  dateLabel?: string;
}

interface OrderDetailsSheetProps {
  open: boolean;
  onClose: () => void;
  order: OrderBillDetails | null;
}

export function OrderDetailsSheet({
  open,
  onClose,
  order,
}: OrderDetailsSheetProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  if (!order) return null;

  const platformFeePaise = 500;
  const deliveryFeePaise = 3000;
  const packagingFeePaise = 1500;
  const preTaxSubtotal = Math.max(
    0,
    Math.round(
      (order.totalPaise - platformFeePaise - deliveryFeePaise - packagingFeePaise) /
        1.05,
    ),
  );
  const gstPaise = Math.max(
    0,
    order.totalPaise -
      preTaxSubtotal -
      platformFeePaise -
      deliveryFeePaise -
      packagingFeePaise,
  );

  const body = (
    <div className="flex flex-col gap-4 text-sm">
      <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-extrabold">{order.restaurantName}</span>
          <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)]">
            <Receipt className="h-3.5 w-3.5" />
            {order.orderNumber}
          </span>
        </div>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {order.itemsSummary}
        </p>
        {order.dateLabel && (
          <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
            {order.dateLabel}
          </p>
        )}
      </div>

      <div className="space-y-2 rounded-2xl bg-black/5 p-4 text-xs dark:bg-white/5">
        <div className="flex justify-between">
          <span className="text-[var(--text-secondary)]">Item Subtotal</span>
          <span className="font-semibold">₹{(preTaxSubtotal / 100).toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--text-secondary)]">GST (5%)</span>
          <span className="font-semibold">₹{(gstPaise / 100).toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--text-secondary)]">Platform Fee</span>
          <span className="font-semibold">₹{(platformFeePaise / 100).toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--text-secondary)]">Packaging Fee</span>
          <span className="font-semibold">₹{(packagingFeePaise / 100).toFixed(2)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--text-secondary)]">Delivery Fee</span>
          <span className="font-semibold">₹{(deliveryFeePaise / 100).toFixed(2)}</span>
        </div>
        <div className="my-1 border-t border-black/10 dark:border-white/10" />
        <div className="flex justify-between text-sm font-extrabold">
          <span>Grand Total ({order.paymentMethod ?? 'PAID'})</span>
          <span>₹{(order.totalPaise / 100).toFixed(2)}</span>
        </div>
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <MobileBottomSheet open={open} onClose={onClose} title="Order Bill & Details">
        {body}
      </MobileBottomSheet>
    );
  }

  return (
    <GlassSheet open={open} onClose={onClose} title="Order Bill & Details">
      {body}
    </GlassSheet>
  );
}
