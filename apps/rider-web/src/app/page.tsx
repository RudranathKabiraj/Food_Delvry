'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Banknote,
  Bell,
  Bike,
  CheckCircle2,
  KeyRound,
  MapPin,
  PackageCheck,
  User,
  X,
} from 'lucide-react';
import {
  DesktopSmoothScroll,
  GlassCard,
  SpringButton,
} from '@food-delvry/ui';
import type { SyncedOrder } from '@/app/api/orders-sync/route';

type DeliveryStage = 'OFFERED' | 'ACCEPTED' | 'PICKED_UP' | 'DELIVERED';

interface ReadyAlert {
  orderId: string;
  orderNumber: string;
  restaurantName: string;
  pickupPin: string;
  itemCount: number;
  receivedAt: string;
}

const FALLBACK_ORDER: SyncedOrder = {
  id: 'ord-2',
  orderNumber: 'GB-9820F',
  pickupPin: '7394',
  customerName: 'Diya Nair',
  dropAddress: '42 Indiranagar 100 Feet Rd',
  restaurantName: 'Glasshouse Bistro',
  restaurantAddress: '12 Church Street, Bengaluru',
  items: [
    {
      itemCode: 'ITEM-9820F-1',
      name: 'Smoked Peri-Peri Chicken Bowl',
      quantity: 2,
      packed: false,
    },
  ],
  itemsSummary: '2x Smoked Peri-Peri Chicken Bowl',
  totalPaise: 81800,
  paymentMethod: 'COD',
  status: 'PREPARING',
  timeAgo: '6 mins ago',
};

function playChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [660, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.12);
      gain.gain.setValueAtTime(0.08, now + i * 0.12);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.12 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.12);
      osc.stop(now + i * 0.12 + 0.26);
    });
  } catch {
    // Ignore audio autoplay restrictions
  }
}

export default function RiderPortalPage() {
  const [isOnline, setIsOnline] = useState(true);
  const [stage, setStage] = useState<DeliveryStage>('OFFERED');
  const [codCollectedPaise, setCodCollectedPaise] = useState(0);
  const [orders, setOrders] = useState<SyncedOrder[]>([FALLBACK_ORDER]);
  const [liveBanner, setLiveBanner] = useState<ReadyAlert | null>(null);
  const [readyAlerts, setReadyAlerts] = useState<ReadyAlert[]>([]);
  const [signedInName, setSignedInName] = useState<string | null>(null);
  const knownReadyIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('glassbite_rider_user');
      if (raw) {
        const parsed = JSON.parse(raw) as { name?: string };
        if (parsed.name) setSignedInName(parsed.name);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    let active = true;

    const pollOrders = () => {
      fetch('/api/orders-sync', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d: { orders?: SyncedOrder[] }) => {
          if (!active || !Array.isArray(d.orders) || d.orders.length === 0) {
            return;
          }
          setOrders(d.orders);

          const readyNow = d.orders.filter(
            (o) => o.status === 'READY_FOR_PICKUP',
          );

          if (!initializedRef.current) {
            initializedRef.current = true;
            readyNow.forEach((o) => knownReadyIdsRef.current.add(o.id));
            if (readyNow.length > 0) {
              const initialAlerts = readyNow.map((o) => ({
                orderId: o.id,
                orderNumber: o.orderNumber,
                restaurantName: o.restaurantName,
                pickupPin: o.pickupPin,
                itemCount: o.items.length,
                receivedAt: 'Ready now',
              }));
              setReadyAlerts(initialAlerts);
            }
            return;
          }

          const newlyReady = readyNow.filter(
            (o) => !knownReadyIdsRef.current.has(o.id),
          );
          if (newlyReady.length > 0) {
            newlyReady.forEach((o) => knownReadyIdsRef.current.add(o.id));
            const first = newlyReady[0];
            const alert: ReadyAlert = {
              orderId: first.id,
              orderNumber: first.orderNumber,
              restaurantName: first.restaurantName,
              pickupPin: first.pickupPin,
              itemCount: first.items.length,
              receivedAt: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            };
            setLiveBanner(alert);
            setReadyAlerts((prev) => [
              alert,
              ...prev.filter((a) => a.orderId !== alert.orderId),
            ]);
            playChime();
          }

          // Clean up knownReadyIds if orders were reset
          const readyIdSet = new Set(readyNow.map((o) => o.id));
          for (const id of Array.from(knownReadyIdsRef.current)) {
            if (!readyIdSet.has(id)) {
              knownReadyIdsRef.current.delete(id);
            }
          }
        })
        .catch(() => undefined);
    };

    pollOrders();
    const timer = setInterval(pollOrders, 1200);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const primaryOrder = useMemo(
    () =>
      orders.find((o) => o.status === 'READY_FOR_PICKUP') ??
      orders.find((o) => o.status === 'OUT_FOR_DELIVERY') ??
      orders.find((o) => o.id === 'ord-2') ??
      orders[0] ??
      FALLBACK_ORDER,
    [orders],
  );

  const effectiveStage: DeliveryStage =
    primaryOrder.status === 'DELIVERED'
      ? 'DELIVERED'
      : primaryOrder.status === 'OUT_FOR_DELIVERY'
        ? 'PICKED_UP'
        : primaryOrder.assignedRider
          ? 'ACCEPTED'
          : stage;

  const syncRiderAccept = async (id: string) => {
    const riderInfo = {
      name: signedInName ?? 'Vikram Rider',
      phone: '+91 98450 22110',
      vehicleNumber: 'KA-01-AB-1234',
      acceptedAt: new Date().toISOString(),
    };
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, assignedRider: riderInfo } : o)),
    );
    try {
      await fetch('/api/orders-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, assignedRider: riderInfo }),
      });
    } catch {
      // Optimistic state already updated
    }
  };

  const syncOrderStatus = async (
    id: string,
    status: 'OUT_FOR_DELIVERY' | 'DELIVERED',
  ) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === id ? { ...o, status } : o)),
    );
    try {
      await fetch('/api/orders-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
    } catch {
      // Optimistic state already updated
    }
  };

  const handleAdvance = () => {
    if (effectiveStage === 'OFFERED') {
      setStage('ACCEPTED');
      void syncRiderAccept(primaryOrder.id);
    } else if (effectiveStage === 'ACCEPTED') {
      setStage('PICKED_UP');
      void syncOrderStatus(primaryOrder.id, 'OUT_FOR_DELIVERY');
    } else if (effectiveStage === 'PICKED_UP') {
      setStage('DELIVERED');
      if (primaryOrder.paymentMethod === 'COD') {
        setCodCollectedPaise((v) => v + primaryOrder.totalPaise);
      }
      void syncOrderStatus(primaryOrder.id, 'DELIVERED');
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col gap-4 px-3.5 pb-28 pt-4 sm:gap-6 sm:px-6 sm:pb-16 sm:pt-8">
      <DesktopSmoothScroll />

      <header className="flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <div className="liquid-glass flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:h-11 sm:w-11">
            <Bike className="h-5 w-5 text-[var(--accent)]" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight sm:text-xl">
              GlassBite Rider
            </h1>
            <p className="hidden truncate text-xs text-[var(--text-secondary)] sm:block">
              Delivery Partner Portal
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            className="liquid-glass relative inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold"
            aria-label="Ready pickup notifications"
          >
            <Bell
              className={`h-3.5 w-3.5 ${
                readyAlerts.length > 0
                  ? 'text-emerald-500'
                  : 'text-[var(--text-secondary)]'
              }`}
            />
            <span className="hidden sm:inline">Alerts</span>
            {readyAlerts.length > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white">
                {readyAlerts.length}
              </span>
            )}
          </div>
          <Link
            href="/account"
            className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold hover:opacity-90"
          >
            <User className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden max-w-[120px] truncate sm:inline">
              {signedInName ?? 'Sign In'}
            </span>
          </Link>
        </div>
      </header>

      {/* Instant Order-Ready Notification Banner */}
      {liveBanner && (
        <div
          role="status"
          aria-live="polite"
          className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-3.5 shadow-lg"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-white">
              <PackageCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-300">
                Order Ready for Takeaway — {liveBanner.orderNumber}
              </p>
              <p className="text-xs text-[var(--text-primary)]">
                {liveBanner.restaurantName} • Pickup PIN:{' '}
                <span className="font-extrabold">{liveBanner.pickupPin}</span> •{' '}
                {liveBanner.itemCount} item(s) packed at counter
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLiveBanner(null)}
            aria-label="Dismiss notification"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-black/8 hover:bg-black/14 dark:bg-white/12 dark:hover:bg-white/20 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        <GlassCard className="flex flex-wrap items-center justify-between gap-4 md:col-span-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-[var(--text-secondary)]">
              Vikram Rider • KA-01-AB-1234
            </p>
            <h2 className="mt-1 text-xl font-bold">
              {isOnline ? 'On Duty • Streaming GPS' : 'Off Duty'}
            </h2>
          </div>
          <SpringButton
            variant={isOnline ? 'primary' : 'glass'}
            onClick={() => setIsOnline((v) => !v)}
          >
            <Bike className="h-4 w-4" />
            {isOnline ? 'Go Offline' : 'Go Online'}
          </SpringButton>
        </GlassCard>

        <GlassCard>
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <Banknote className="h-4 w-4 text-emerald-500" />
            COD Cash in Hand
          </div>
          <p className="mt-2 text-2xl font-bold">
            ₹{(codCollectedPaise / 100).toFixed(2)}
          </p>
          <p className="text-xs text-[var(--text-secondary)]">Trip Payout: ₹45.00</p>
        </GlassCard>
      </section>

      <GlassCard className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-bold">
              Active Dispatch • {primaryOrder.orderNumber}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/5 px-2.5 py-1 text-xs font-extrabold dark:bg-white/10">
              <KeyRound className="h-3.5 w-3.5 text-[var(--accent)]" />
              PIN {primaryOrder.pickupPin}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {primaryOrder.status === 'READY_FOR_PICKUP' && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-extrabold text-emerald-500">
                <PackageCheck className="h-3.5 w-3.5" />
                READY AT COUNTER
              </span>
            )}
            <span className="rounded-full bg-[var(--accent)]/15 px-3 py-1 text-xs font-bold text-[var(--accent)]">
              {effectiveStage}
            </span>
          </div>
        </div>

        <div className="grid gap-3 text-sm md:grid-cols-2">
          <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/10">
            <p className="text-xs font-bold text-[var(--text-secondary)]">PICKUP</p>
            <p className="mt-1 font-semibold">{primaryOrder.restaurantName}</p>
            <p className="text-xs text-[var(--text-secondary)]">
              {primaryOrder.restaurantAddress}
            </p>
          </div>
          <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/10">
            <p className="text-xs font-bold text-[var(--text-secondary)]">DROP</p>
            <p className="mt-1 font-semibold">
              {primaryOrder.customerName} ({primaryOrder.paymentMethod}: ₹
              {(primaryOrder.totalPaise / 100).toFixed(2)})
            </p>
            <p className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
              {primaryOrder.dropAddress}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/10">
          <p className="text-xs font-bold text-[var(--text-secondary)]">
            UNIQUE ITEM IDS TO VERIFY AT COUNTER
          </p>
          <div className="mt-2 space-y-1.5">
            {primaryOrder.items.map((item) => (
              <div
                key={item.itemCode}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-semibold">
                  {item.quantity}x {item.name}
                </span>
                <span className="font-mono text-[11px] font-bold text-[var(--accent)]">
                  {item.itemCode}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="hidden sm:flex items-center justify-end gap-3">
          {effectiveStage === 'DELIVERED' ? (
            <span className="inline-flex items-center gap-2 text-sm font-bold text-emerald-500">
              <CheckCircle2 className="h-5 w-5" />
              Delivered &amp; Settled
            </span>
          ) : (
            <SpringButton onClick={handleAdvance}>
              {effectiveStage === 'OFFERED' && 'Accept Delivery'}
              {effectiveStage === 'ACCEPTED' && 'Mark Picked Up'}
              {effectiveStage === 'PICKED_UP' &&
                (primaryOrder.paymentMethod === 'COD'
                  ? `Collect ₹${(primaryOrder.totalPaise / 100).toFixed(0)} COD & Deliver`
                  : 'Complete Delivery')}
            </SpringButton>
          )}
        </div>
      </GlassCard>

      {/* Mobile Sticky Thumb-Action Bar (< 640px) */}
      <div className="liquid-glass fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-full px-4 py-2.5 shadow-2xl sm:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs font-extrabold">
            {primaryOrder.orderNumber} • PIN {primaryOrder.pickupPin}
          </p>
          <p className="truncate text-[10px] text-[var(--text-secondary)]">
            {effectiveStage}
          </p>
        </div>
        {effectiveStage === 'DELIVERED' ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-emerald-500">
            <CheckCircle2 className="h-4 w-4" />
            Settled
          </span>
        ) : (
          <SpringButton onClick={handleAdvance} className="shrink-0 px-4 py-2 text-xs">
            {effectiveStage === 'OFFERED' && 'Accept'}
            {effectiveStage === 'ACCEPTED' && 'Mark Picked Up'}
            {effectiveStage === 'PICKED_UP' &&
              (primaryOrder.paymentMethod === 'COD'
                ? `Collect ₹${(primaryOrder.totalPaise / 100).toFixed(0)}`
                : 'Deliver')}
          </SpringButton>
        )}
      </div>
    </main>
  );
}
