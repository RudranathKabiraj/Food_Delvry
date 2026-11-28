'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bell,
  Bike,
  Check,
  ChevronRight,
  ClipboardList,
  IndianRupee,
  KeyRound,
  PackageCheck,
  Phone,
  Power,
  Printer,
  Receipt,
  RotateCcw,
  Settings,
  Store,
  User,
  Utensils,
  X,
} from 'lucide-react';
import type { OrderStatus } from '@food-delvry/shared';
import {
  DesktopSmoothScroll,
  GlassCard,
  SpringButton,
} from '@food-delvry/ui';
import { PartnerMenuManager } from '@/features/menu/PartnerMenuManager';
import { TimeSelect } from '@/components/TimeSelect';
import { usePartnerNav } from '@/components/PartnerNavContext';
import type { SyncedOrder } from '@/app/api/orders-sync/route';

const INITIAL_ORDERS: SyncedOrder[] = [
  {
    id: 'ord-1',
    orderNumber: 'GB-9821A',
    pickupPin: '4821',
    customerName: 'Aarav Sharma',
    dropAddress: '18 Koramangala 4th Block',
    restaurantName: 'Glasshouse Bistro',
    restaurantAddress: '12 Church Street, Bengaluru',
    items: [
      {
        itemCode: 'ITEM-9821A-1',
        name: 'Truffle Mushroom Risotto Bowl (Large)',
        quantity: 1,
        packed: false,
      },
      {
        itemCode: 'ITEM-9821A-2',
        name: 'Garlic Herb Sourdough',
        quantity: 2,
        packed: false,
      },
    ],
    itemsSummary: '1x Truffle Mushroom Risotto Bowl (Large), 2x Garlic Herb Sourdough',
    totalPaise: 50900,
    paymentMethod: 'RAZORPAY',
    status: 'PLACED',
    timeAgo: '1 min ago',
  },
  {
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
        packed: true,
      },
    ],
    itemsSummary: '2x Smoked Peri-Peri Chicken Bowl',
    totalPaise: 81800,
    paymentMethod: 'COD',
    status: 'PREPARING',
    timeAgo: '6 mins ago',
  },
];

type PartnerTab = 'orders' | 'cashier' | 'menu' | 'payouts' | 'settings';

export default function PartnerDashboardPage() {
  const { tab, setTab, setIncomingCount, setReadyCount } = usePartnerNav();
  const [orderFilter, setOrderFilter] = useState<'ALL' | OrderStatus>('ALL');
  const [isOpen, setIsOpen] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [opensAt, setOpensAt] = useState('09:00');
  const [closesAt, setClosesAt] = useState('23:30');
  const [prepMins, setPrepMins] = useState('20');
  const [orders, setOrders] = useState<SyncedOrder[]>(INITIAL_ORDERS);
  const [readyNotice, setReadyNotice] = useState<string | null>(null);
  const [riderNotice, setRiderNotice] = useState<{
    orderNumber: string;
    riderName: string;
    vehicleNumber: string;
    phone: string;
  } | null>(null);
  const [signedInName, setSignedInName] = useState<string | null>(null);
  const knownRiderIdsRef = useRef<Set<string>>(new Set());
  const riderInitRef = useRef(false);

  useEffect(() => {
    try {
      const paramTab = new URLSearchParams(window.location.search).get('tab');
      if (
        paramTab === 'orders' ||
        paramTab === 'cashier' ||
        paramTab === 'menu' ||
        paramTab === 'payouts' ||
        paramTab === 'settings'
      ) {
        setTab(paramTab);
      }
      const raw = window.localStorage.getItem('glassbite_partner_user');
      if (raw) {
        const parsed = JSON.parse(raw) as { name?: string };
        if (parsed.name) setSignedInName(parsed.name);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistStore = (next: {
    isOpen: boolean;
    opensAt: string;
    closesAt: string;
  }) => {
    void fetch('/api/store-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 'glasshouse-bistro': next }),
    });
  };

  useEffect(() => {
    fetch('/api/store-status', { cache: 'no-store' })
      .then((r) => r.json())
      .then(
        (
          d: Record<
            string,
            boolean | { isOpen: boolean; opensAt?: string; closesAt?: string }
          >,
        ) => {
          const entry = d['glasshouse-bistro'];
          if (typeof entry === 'boolean') {
            setIsOpen(entry);
          } else if (entry) {
            setIsOpen(entry.isOpen);
            if (entry.opensAt) setOpensAt(entry.opensAt);
            if (entry.closesAt) setClosesAt(entry.closesAt);
          }
        },
      )
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    const loadOrders = () => {
      fetch('/api/orders-sync', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d: { orders?: SyncedOrder[] }) => {
          if (active && Array.isArray(d.orders) && d.orders.length > 0) {
            setOrders(d.orders);
            const withRider = d.orders.filter((o) => Boolean(o.assignedRider));
            if (!riderInitRef.current) {
              riderInitRef.current = true;
              withRider.forEach((o) => knownRiderIdsRef.current.add(o.id));
            } else {
              const newlyAssigned = withRider.find(
                (o) => !knownRiderIdsRef.current.has(o.id),
              );
              if (newlyAssigned?.assignedRider) {
                knownRiderIdsRef.current.add(newlyAssigned.id);
                setRiderNotice({
                  orderNumber: newlyAssigned.orderNumber,
                  riderName: newlyAssigned.assignedRider.name,
                  vehicleNumber: newlyAssigned.assignedRider.vehicleNumber,
                  phone: newlyAssigned.assignedRider.phone,
                });
                if (soundEnabled) {
                  try {
                    const AudioCtx =
                      window.AudioContext ||
                      (
                        window as unknown as {
                          webkitAudioContext?: typeof AudioContext;
                        }
                      ).webkitAudioContext;
                    if (AudioCtx) {
                      const ctx = new AudioCtx();
                      const osc = ctx.createOscillator();
                      const gain = ctx.createGain();
                      osc.frequency.setValueAtTime(784, ctx.currentTime);
                      gain.gain.setValueAtTime(0.06, ctx.currentTime);
                      gain.gain.exponentialRampToValueAtTime(
                        0.001,
                        ctx.currentTime + 0.25,
                      );
                      osc.connect(gain);
                      gain.connect(ctx.destination);
                      osc.start();
                      osc.stop(ctx.currentTime + 0.26);
                    }
                  } catch {
                    // Ignore audio restriction
                  }
                }
              }
              const currentSet = new Set(withRider.map((o) => o.id));
              for (const id of Array.from(knownRiderIdsRef.current)) {
                if (!currentSet.has(id)) knownRiderIdsRef.current.delete(id);
              }
            }
          }
        })
        .catch(() => undefined);
    };
    loadOrders();
    const timer = setInterval(loadOrders, 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleToggleOpen = () => {
    const next = !isOpen;
    setIsOpen(next);
    persistStore({ isOpen: next, opensAt, closesAt });
  };

  const updateStatus = async (id: string, status: OrderStatus) => {
    const targetOrder = orders.find((o) => o.id === id);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === id
          ? {
              ...o,
              status,
              ...(status === 'READY_FOR_PICKUP'
                ? {
                    readyAt: new Date().toISOString(),
                    items: o.items.map((item) => ({ ...item, packed: true })),
                  }
                : {}),
            }
          : o,
      ),
    );
    if (status === 'READY_FOR_PICKUP' && targetOrder) {
      setReadyNotice(
        `Order ${targetOrder.orderNumber} marked Ready • Rider notified instantly (PIN: ${targetOrder.pickupPin})`,
      );
      setTimeout(() => setReadyNotice(null), 5000);
    }
    try {
      const res = await fetch('/api/orders-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_status', id, status }),
      });
      const data = (await res.json()) as { orders?: SyncedOrder[] };
      if (Array.isArray(data.orders)) setOrders(data.orders);
    } catch {
      // Optimistic state already applied
    }
  };

  const toggleItemPacked = async (id: string, itemCode: string) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id !== id
          ? o
          : {
              ...o,
              items: o.items.map((it) =>
                it.itemCode === itemCode ? { ...it, packed: !it.packed } : it,
              ),
            },
      ),
    );
    try {
      await fetch('/api/orders-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'toggle_item_packed', id, itemCode }),
      });
    } catch {
      // Optimistic state already applied
    }
  };

  const resetDemoOrders = async () => {
    const res = await fetch('/api/orders-sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reset' }),
    });
    const data = (await res.json()) as { orders?: SyncedOrder[] };
    if (Array.isArray(data.orders)) setOrders(data.orders);
  };

  const incomingCount = useMemo(
    () => orders.filter((o) => o.status === 'PLACED').length,
    [orders],
  );
  const readyCount = useMemo(
    () => orders.filter((o) => o.status === 'READY_FOR_PICKUP').length,
    [orders],
  );

  useEffect(() => {
    setIncomingCount(incomingCount);
    setReadyCount(readyCount);
  }, [incomingCount, readyCount, setIncomingCount, setReadyCount]);

  const readyOrders = useMemo(
    () => orders.filter((o) => o.status === 'READY_FOR_PICKUP'),
    [orders],
  );
  const handedOverOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === 'OUT_FOR_DELIVERY' || o.status === 'DELIVERED',
      ),
    [orders],
  );
  const visibleOrders = useMemo(
    () =>
      orderFilter === 'ALL'
        ? orders
        : orders.filter((o) => o.status === orderFilter),
    [orders, orderFilter],
  );

  const navItems = [
    { id: 'orders', label: 'Live Orders', mobileLabel: 'Orders', Icon: ClipboardList, badge: incomingCount },
    { id: 'cashier', label: 'Cashier Board', mobileLabel: 'Cashier', Icon: Receipt, badge: readyCount },
    { id: 'menu', label: 'Menu & Scan', mobileLabel: 'Menu', Icon: Utensils },
    { id: 'payouts', label: 'Payouts', mobileLabel: 'Payouts', Icon: IndianRupee },
    { id: 'settings', label: 'Store Settings', mobileLabel: 'Settings', Icon: Settings },
  ] as const;

  return (
    <div className="min-h-dvh pb-24 sm:pb-16">
      <DesktopSmoothScroll />

      {/* Sticky Top Partner Header */}
      <header className="sticky top-0 z-30 border-b border-black/5 bg-[var(--glass-bg)] backdrop-blur-2xl dark:border-white/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:h-20 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-md shadow-blue-500/25 sm:h-10 sm:w-10">
              <Store className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-lg">
                Glasshouse Bistro
              </h1>
              <p className="hidden truncate text-[11px] text-[var(--text-secondary)] sm:block">
                GlassBite Partner Command Center
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <SpringButton
              variant={isOpen ? 'primary' : 'glass'}
              onClick={handleToggleOpen}
              className="px-3 py-1.5 text-xs sm:px-3.5 sm:py-2"
            >
              <Power className="h-3.5 w-3.5" />
              <span>{isOpen ? 'Online' : 'Offline'}</span>
            </SpringButton>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              aria-label="Toggle order sound alerts"
              title="Order sound alerts"
              className={`liquid-glass hidden rounded-full p-2 sm:inline-flex cursor-pointer ${
                soundEnabled ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Bell className="h-4 w-4" />
            </button>

            <Link
              href="/account"
              className="liquid-glass hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold hover:opacity-90 sm:inline-flex"
            >
              <User className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="max-w-[120px] truncate">
                {signedInName ?? 'Account'}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Tablet Navigation Rail (640px - 1023px) */}
      <div className="mx-auto hidden max-w-7xl items-center justify-between gap-3 px-6 pt-5 sm:flex lg:hidden">
        <div className="liquid-glass flex items-center gap-1 rounded-full p-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            const Icon = item.Icon;
            const badge = 'badge' in item ? item.badge : undefined;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer transition ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.mobileLabel}</span>
                {badge !== undefined && badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-[var(--accent)] text-white'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="liquid-glass flex items-center gap-2 rounded-full px-4 py-2 text-xs">
          <span className="text-[var(--text-secondary)]">Today:</span>
          <span className="font-extrabold">₹4,820.00</span>
        </div>
      </div>

      <main className="mx-auto grid max-w-7xl gap-6 px-3.5 pt-4 sm:px-6 sm:pt-5 lg:grid-cols-[260px_1fr] lg:pt-6">
        {/* Desktop Left Navigation Sidebar (>= 1024px) */}
        <aside className="hidden lg:flex flex-col gap-4">
          <GlassCard className="flex flex-col gap-1 p-2.5">
            {navItems.map((item) => {
              const active = tab === item.id;
              const Icon = item.Icon;
              const badge = 'badge' in item ? item.badge : undefined;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold cursor-pointer transition ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-sm'
                      : 'text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </span>
                  {badge !== undefined && badge > 0 ? (
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px] font-bold">
                      {badge}
                    </span>
                  ) : (
                    <ChevronRight className="h-4 w-4 opacity-60" />
                  )}
                </button>
              );
            })}
          </GlassCard>

          <GlassCard className="flex flex-col gap-1">
            <span className="text-xs text-[var(--text-secondary)]">
              Today&apos;s Net Payout
            </span>
            <p className="text-2xl font-extrabold">₹4,820.00</p>
            <span className="text-xs text-emerald-500 font-semibold">
              12 orders delivered
            </span>
          </GlassCard>
        </aside>

        {/* Mobile Compact Payout Strip (< 640px) */}
        <button
          type="button"
          onClick={() => setTab('payouts')}
          className="liquid-glass flex w-full items-center justify-between rounded-2xl px-4 py-2.5 text-left cursor-pointer active:scale-[0.99] transition sm:hidden"
        >
          <div>
            <p className="text-[11px] text-[var(--text-secondary)]">Today&apos;s Net Payout</p>
            <p className="text-base font-extrabold">₹4,820.00</p>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-500">
            12 delivered • View
          </span>
        </button>

        {/* Right Workspace */}
        <section className="flex flex-col gap-5">
          {riderNotice && (
            <div
              role="status"
              aria-live="polite"
              className="liquid-glass flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent)]/12 px-4 py-3 text-xs font-semibold"
            >
              <span className="inline-flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
                  <Bike className="h-4 w-4" />
                </span>
                <span>
                  <strong className="text-[var(--accent)]">
                    Rider Accepted {riderNotice.orderNumber}:
                  </strong>{' '}
                  {riderNotice.riderName} • {riderNotice.vehicleNumber} •{' '}
                  {riderNotice.phone} (Heading for pickup)
                </span>
              </span>
              <button
                type="button"
                onClick={() => setRiderNotice(null)}
                aria-label="Dismiss rider notification"
                className="rounded-full p-1 hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {readyNotice && (
            <div className="liquid-glass flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              <span className="inline-flex items-center gap-2">
                <PackageCheck className="h-4 w-4 shrink-0" />
                {readyNotice}
              </span>
              <button
                type="button"
                onClick={() => setTab('cashier')}
                className="rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-bold text-white cursor-pointer hover:opacity-90"
              >
                Open Cashier Board
              </button>
            </div>
          )}

          {tab === 'orders' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold tracking-tight">
                  Live Order Queue
                </h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['ALL', 'PLACED', 'PREPARING', 'READY_FOR_PICKUP'] as const).map(
                    (f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setOrderFilter(f)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer transition ${
                          orderFilter === f
                            ? 'bg-[var(--accent)] text-white'
                            : 'liquid-glass text-[var(--text-secondary)]'
                        }`}
                      >
                        {f === 'READY_FOR_PICKUP' ? 'READY' : f}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    onClick={resetDemoOrders}
                    title="Reset demo order queue"
                    className="liquid-glass inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer hover:opacity-90"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset
                  </button>
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {visibleOrders.map((order) => (
                  <GlassCard key={order.id} className="flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-base font-extrabold">
                            {order.orderNumber}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-bold text-[var(--text-secondary)] dark:bg-white/10">
                            <KeyRound className="h-3 w-3 text-[var(--accent)]" />
                            PIN {order.pickupPin}
                          </span>
                        </div>
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                            order.status === 'READY_FOR_PICKUP'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-[var(--accent)]/15 text-[var(--accent)]'
                          }`}
                        >
                          {order.status === 'READY_FOR_PICKUP' ? 'READY' : order.status}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold">{order.customerName}</p>
                      <div className="mt-2 space-y-1.5">
                        {order.items.map((item) => (
                          <div
                            key={item.itemCode}
                            className="flex items-center justify-between gap-2 rounded-xl bg-black/5 px-2.5 py-1.5 text-xs dark:bg-white/5"
                          >
                            <span className="truncate font-medium">
                              {item.quantity}x {item.name}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] font-bold text-[var(--accent)]">
                              {item.itemCode}
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="mt-2.5 text-xs font-bold">
                        ₹{(order.totalPaise / 100).toFixed(2)} • {order.paymentMethod} •{' '}
                        <span className="font-normal text-[var(--text-secondary)]">
                          {order.timeAgo}
                        </span>
                      </p>
                      {order.assignedRider && (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--accent)]/10 px-3 py-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[var(--accent)]">
                            <Bike className="h-3.5 w-3.5" />
                            {order.assignedRider.name} ({order.assignedRider.vehicleNumber})
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-secondary)]">
                            <Phone className="h-3 w-3" />
                            {order.assignedRider.phone}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-black/5 pt-3 dark:border-white/10">
                      {order.status === 'PLACED' && (
                        <>
                          <SpringButton onClick={() => updateStatus(order.id, 'PREPARING')}>
                            <Check className="h-4 w-4" /> Accept
                          </SpringButton>
                          <SpringButton
                            variant="glass"
                            onClick={() => updateStatus(order.id, 'CANCELLED')}
                          >
                            <X className="h-4 w-4" /> Reject
                          </SpringButton>
                        </>
                      )}
                      {order.status === 'PREPARING' && (
                        <SpringButton
                          onClick={() => updateStatus(order.id, 'READY_FOR_PICKUP')}
                        >
                          <PackageCheck className="h-4 w-4" /> Mark Ready
                        </SpringButton>
                      )}
                      {order.status === 'READY_FOR_PICKUP' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-500">
                          <PackageCheck className="h-4 w-4" /> Rider Notified • At Counter
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="liquid-glass ml-auto inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold cursor-pointer hover:opacity-90"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        KOT
                      </button>
                    </div>
                  </GlassCard>
                ))}
              </div>
            </>
          )}

          {tab === 'cashier' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">
                    Cashier &amp; Takeaway Counter Board
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Verify unique item IDs and Pickup PIN before handing over to the rider.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetDemoOrders}
                  className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer hover:opacity-90"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Reset Demo Queue
                </button>
              </div>

              {readyOrders.length === 0 ? (
                <GlassCard className="flex flex-col items-center justify-center gap-2 py-10 text-center">
                  <PackageCheck className="h-8 w-8 text-[var(--text-secondary)]" />
                  <p className="text-sm font-bold">No orders waiting at the counter</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Mark an order as Ready in Live Orders to notify the rider and pin it here.
                  </p>
                </GlassCard>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {readyOrders.map((order) => (
                    <GlassCard
                      key={order.id}
                      className="flex flex-col justify-between gap-4 border border-emerald-500/30"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-lg font-extrabold">
                            {order.orderNumber}
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3 py-1 text-xs font-extrabold text-white">
                            <KeyRound className="h-3.5 w-3.5" />
                            PIN {order.pickupPin}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          Ready for Takeaway • {order.customerName} ({order.paymentMethod})
                        </p>
                        {order.assignedRider && (
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--accent)]/12 px-3 py-2 text-xs">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--accent)]">
                              <Bike className="h-3.5 w-3.5" />
                              Rider Coming: {order.assignedRider.name} •{' '}
                              {order.assignedRider.vehicleNumber}
                            </span>
                            <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                              {order.assignedRider.phone}
                            </span>
                          </div>
                        )}

                        <div className="mt-3 space-y-1.5">
                          {order.items.map((item) => (
                            <button
                              key={item.itemCode}
                              type="button"
                              onClick={() => toggleItemPacked(order.id, item.itemCode)}
                              className="flex w-full items-center justify-between gap-2 rounded-xl bg-black/5 px-3 py-2 text-left text-xs cursor-pointer transition hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/15"
                            >
                              <span className="inline-flex items-center gap-2 font-semibold">
                                <span
                                  className={`flex h-4 w-4 items-center justify-center rounded-md border ${
                                    item.packed
                                      ? 'border-emerald-500 bg-emerald-500 text-white'
                                      : 'border-black/20 dark:border-white/25'
                                  }`}
                                >
                                  {item.packed && <Check className="h-3 w-3" />}
                                </span>
                                {item.quantity}x {item.name}
                              </span>
                              <span className="font-mono text-[10px] font-bold text-[var(--accent)]">
                                {item.itemCode}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-black/5 pt-3 dark:border-white/10">
                        <span className="text-xs font-bold text-emerald-500">
                          Rider Notified
                        </span>
                        <SpringButton onClick={() => updateStatus(order.id, 'OUT_FOR_DELIVERY')}>
                          <Check className="h-4 w-4" />
                          Hand Over to Rider
                        </SpringButton>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}

              {handedOverOrders.length > 0 && (
                <GlassCard className="flex flex-col gap-2">
                  <h3 className="text-sm font-bold">Recently Handed Over</h3>
                  <div className="divide-y divide-black/5 dark:divide-white/10">
                    {handedOverOrders.map((order) => (
                      <div
                        key={order.id}
                        className="flex items-center justify-between py-2 text-xs"
                      >
                        <span className="font-bold">
                          {order.orderNumber} • {order.customerName}
                        </span>
                        <span className="rounded-full bg-black/5 px-2.5 py-0.5 font-semibold text-[var(--text-secondary)] dark:bg-white/10">
                          {order.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              )}
            </>
          )}

          {tab === 'menu' && <PartnerMenuManager />}

          {tab === 'payouts' && (
            <>
              <h2 className="text-xl font-extrabold tracking-tight">
                Payouts &amp; Commission Ledger
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <GlassCard>
                  <p className="text-xs text-[var(--text-secondary)]">Gross Sales</p>
                  <p className="mt-1 text-2xl font-extrabold">₹5,878.00</p>
                </GlassCard>
                <GlassCard>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Platform Fee (18%)
                  </p>
                  <p className="mt-1 text-2xl font-extrabold">₹1,058.00</p>
                </GlassCard>
                <GlassCard>
                  <p className="text-xs text-[var(--text-secondary)]">Net Payout</p>
                  <p className="mt-1 text-2xl font-extrabold text-emerald-500">
                    ₹4,820.00
                  </p>
                </GlassCard>
              </div>
            </>
          )}

          {tab === 'settings' && (
            <>
              <h2 className="text-xl font-extrabold tracking-tight">
                Store Timings &amp; Operations
              </h2>
              <GlassCard className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-4">
                  <TimeSelect
                    label="Opens"
                    value={opensAt}
                    onChange={(val) => {
                      setOpensAt(val);
                      persistStore({ isOpen, opensAt: val, closesAt });
                    }}
                  />
                  <TimeSelect
                    label="Closes"
                    value={closesAt}
                    onChange={(val) => {
                      setClosesAt(val);
                      persistStore({ isOpen, opensAt, closesAt: val });
                    }}
                  />
                </div>
                <label className="flex max-w-xs flex-col gap-1.5 text-xs font-semibold text-[var(--text-secondary)]">
                  Average Preparation Time (mins)
                  <input
                    type="number"
                    min="5"
                    max="90"
                    value={prepMins}
                    onChange={(e) => setPrepMins(e.target.value)}
                    className="rounded-2xl bg-black/5 px-4 py-2.5 text-sm text-[var(--text-primary)] outline-none dark:bg-white/10"
                  />
                </label>
              </GlassCard>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
