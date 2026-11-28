'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  ChefHat,
  Clock,
  Home,
  PackageCheck,
  Receipt,
  Star,
  Store,
} from 'lucide-react';
import type { OrderStatus } from '@food-delvry/shared';
import { GlassCard } from '@/components/glass/GlassCard';
import { SpringButton } from '@/components/glass/SpringButton';
import type { CustomerSyncedOrder } from '@/app/api/orders-sync/route';
import { RateOrderSheet } from '@/features/customer/RateOrderSheet';
import { OrderDetailsSheet } from '@/features/customer/OrderDetailsSheet';

const STAGES: { status: OrderStatus; label: string; sub: string }[] = [
  { status: 'PLACED', label: 'Order Placed', sub: 'Sent to restaurant' },
  {
    status: 'PREPARING',
    label: 'Food is Cooking',
    sub: 'Estimated prep time: 10–20 mins',
  },
  {
    status: 'READY_FOR_PICKUP',
    label: 'Cooking Done • Ready for Pickup',
    sub: 'Packed & waiting at counter for rider',
  },
  {
    status: 'OUT_FOR_DELIVERY',
    label: 'Handed Over to Rider',
    sub: 'Your order is on the way',
  },
  {
    status: 'DELIVERED',
    label: 'Delivered',
    sub: 'Enjoy your meal!',
  },
];

export default function OrderTrackerPage({
  params,
}: {
  params: { id: string };
}) {
  const [liveOrder, setLiveOrder] = useState<CustomerSyncedOrder | null>(null);
  const [cookingPct, setCookingPct] = useState(35);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [billOpen, setBillOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const poll = () => {
      fetch('/api/orders-sync', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d: { orders?: CustomerSyncedOrder[] }) => {
          if (!active || !Array.isArray(d.orders)) return;
          const match =
            d.orders.find(
              (o) =>
                o.orderNumber.toLowerCase() === params.id.toLowerCase() ||
                o.id === params.id,
            ) ?? d.orders[0];
          if (match) setLiveOrder(match);
        })
        .catch(() => undefined);
    };
    poll();
    const timer = setInterval(poll, 1500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [params.id]);

  // Smooth UI-only cooking progress while PREPARING (avoids server load)
  useEffect(() => {
    if (liveOrder?.status !== 'PREPARING') return;
    const interval = setInterval(() => {
      setCookingPct((prev) => (prev >= 88 ? 88 : prev + 3));
    }, 1500);
    return () => clearInterval(interval);
  }, [liveOrder?.status]);

  const currentStatus: OrderStatus = liveOrder?.status ?? 'PREPARING';
  const stageIdx = Math.max(
    0,
    STAGES.findIndex((s) => s.status === currentStatus),
  );

  const etaLabel =
    currentStatus === 'PLACED'
      ? 'Arriving in ~24 mins'
      : currentStatus === 'PREPARING'
        ? 'Arriving in ~18 mins'
        : currentStatus === 'READY_FOR_PICKUP'
          ? 'Arriving in ~14 mins'
          : currentStatus === 'OUT_FOR_DELIVERY'
            ? 'Arriving in ~8 mins'
            : 'Delivered';

  const hasLeftRestaurant =
    currentStatus === 'OUT_FOR_DELIVERY' || currentStatus === 'DELIVERED';

  const statusHeadline =
    currentStatus === 'PLACED'
      ? "Order placed • Hasn't left the restaurant yet"
      : currentStatus === 'PREPARING'
        ? "Under cooking • Hasn't left the restaurant yet"
        : currentStatus === 'READY_FOR_PICKUP'
          ? "Cooking done • At restaurant counter for rider"
          : currentStatus === 'OUT_FOR_DELIVERY'
            ? 'Handed over to rider • On the way to you!'
            : 'Order delivered! Please rate your dishes';

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-5 px-4 py-6 sm:gap-6 sm:px-6 sm:py-8">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </Link>

      {/* Live Status Notification Banner */}
      <GlassCard className="flex flex-wrap items-center justify-between gap-3 border border-[var(--accent)]/25">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent)] text-white">
            {currentStatus === 'PREPARING' ? (
              <ChefHat className="h-5 w-5" />
            ) : currentStatus === 'READY_FOR_PICKUP' ? (
              <PackageCheck className="h-5 w-5" />
            ) : currentStatus === 'OUT_FOR_DELIVERY' ? (
              <Bike className="h-5 w-5" />
            ) : (
              <CheckCircle2 className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              {liveOrder?.restaurantName ?? 'Glasshouse Bistro'} •{' '}
              {liveOrder?.orderNumber ?? params.id}
            </p>
            <h1 className="text-base font-extrabold sm:text-lg">
              {statusHeadline}
            </h1>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent)]/15 px-3 py-1 text-xs font-bold text-[var(--accent)]">
          <Clock className="h-3.5 w-3.5" />
          {etaLabel}
        </span>
      </GlassCard>

      {/* Lightweight Route & Departure Card (no heavy live GPS map required) */}
      <GlassCard className="flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <Store className="h-4 w-4 text-[var(--accent)]" />
            {liveOrder?.restaurantName ?? 'Glasshouse Bistro'}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              hasLeftRestaurant
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'bg-amber-500/15 text-amber-500'
            }`}
          >
            {hasLeftRestaurant ? 'Left Restaurant' : 'At Restaurant'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Home className="h-4 w-4 text-emerald-500" />
            {liveOrder?.dropAddress ?? 'Your Address'}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
          <div
            style={{
              width:
                currentStatus === 'DELIVERED'
                  ? '100%'
                  : currentStatus === 'OUT_FOR_DELIVERY'
                    ? '75%'
                    : currentStatus === 'READY_FOR_PICKUP'
                      ? '45%'
                      : '22%',
            }}
            className="h-full rounded-full bg-gradient-to-r from-[#0a84ff] to-emerald-500 transition-all duration-700"
          />
        </div>
      </GlassCard>

      {/* UI-only smooth cooking indicator */}
      {currentStatus === 'PREPARING' && (
        <GlassCard className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[var(--accent)]">
              <ChefHat className="h-4 w-4" />
              Kitchen is preparing your meal
            </span>
            <span className="text-[var(--text-secondary)]">10–20 min window</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div
              style={{ width: `${cookingPct}%` }}
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-700"
            />
          </div>
        </GlassCard>
      )}

      <GlassCard className="flex flex-col gap-4">
        <h2 className="text-base font-extrabold">Live Order Progress</h2>
        <div className="flex flex-col gap-2.5">
          {STAGES.map((stage, i) => {
            const done = i <= stageIdx;
            const active = i === stageIdx;
            return (
              <div
                key={stage.status}
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm transition ${
                  active
                    ? 'bg-[var(--accent)]/15 font-bold text-[var(--accent)]'
                    : done
                      ? 'bg-emerald-500/15 font-semibold text-emerald-600 dark:text-emerald-400'
                      : 'bg-black/5 text-[var(--text-secondary)] dark:bg-white/5'
                }`}
              >
                <div>
                  <p>{stage.label}</p>
                  <p className="text-[11px] opacity-80">{stage.sub}</p>
                </div>
                {done && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <SpringButton variant="glass" onClick={() => setBillOpen(true)}>
            <Receipt className="h-4 w-4" />
            View Bill &amp; GST
          </SpringButton>
          {currentStatus === 'DELIVERED' && (
            <SpringButton onClick={() => setRatingOpen(true)}>
              <Star className="h-4 w-4 fill-current" />
              Rate Your Dishes
            </SpringButton>
          )}
        </div>
      </GlassCard>

      <OrderDetailsSheet
        open={billOpen}
        onClose={() => setBillOpen(false)}
        order={{
          orderNumber: liveOrder?.orderNumber ?? params.id,
          restaurantName: liveOrder?.restaurantName ?? 'Glasshouse Bistro',
          itemsSummary:
            liveOrder?.itemsSummary ?? '1x Truffle Mushroom Risotto Bowl',
          totalPaise: liveOrder?.totalPaise ?? 42695,
          paymentMethod: liveOrder?.paymentMethod ?? 'RAZORPAY',
        }}
      />

      <RateOrderSheet
        open={ratingOpen}
        onClose={() => setRatingOpen(false)}
        orderId={liveOrder?.orderNumber ?? params.id}
        restaurantId="glasshouse-bistro"
        restaurantName={liveOrder?.restaurantName ?? 'Glasshouse Bistro'}
        dishes={
          liveOrder?.items.map((it) => ({
            menuItemId: it.itemCode,
            name: it.name,
          })) ?? [{ menuItemId: 'gb-1', name: 'Truffle Mushroom Risotto Bowl' }]
        }
      />
    </main>
  );
}
