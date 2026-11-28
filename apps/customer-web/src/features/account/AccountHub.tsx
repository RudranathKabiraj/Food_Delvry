'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Heart,
  HelpCircle,
  Home,
  LogOut,
  MapPin,
  Package,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Star,
  Trash2,
  Wallet,
} from 'lucide-react';
import { GlassCard, SpringButton, AuthPortalCard, ThemeToggle } from '@food-delvry/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { useCart } from '@/features/customer/CartContext';
import { DEMO_RESTAURANTS } from '@/features/customer/types';
import { useLiveRatings } from '@/features/customer/useLiveRatings';
import { RateOrderSheet, type RateableDish } from '@/features/customer/RateOrderSheet';
import {
  OrderDetailsSheet,
  type OrderBillDetails,
} from '@/features/customer/OrderDetailsSheet';
import type { CustomerSyncedOrder } from '@/app/api/orders-sync/route';

const PAST_ORDERS = [
  {
    id: 'GB-9814C',
    restaurantId: 'glasshouse-bistro',
    restaurantName: 'Glasshouse Bistro',
    area: 'Church Street',
    imageUrl: '/images/risotto.jpg',
    itemsText: '1x Truffle Mushroom Risotto Bowl',
    dishes: [{ menuItemId: 'gb-1', name: 'Truffle Mushroom Risotto Bowl' }],
    totalPaise: 42695,
    status: 'DELIVERED',
    date: 'Yesterday, 8:40 PM',
  },
  {
    id: 'GB-9790A',
    restaurantId: 'greenleaf-kitchen',
    restaurantName: 'GreenLeaf Pure Veg',
    area: 'Indiranagar',
    imageUrl: '/images/dosa.jpg',
    itemsText: '2x Ghee Podi Masala Dosa',
    dishes: [{ menuItemId: 'gl-1', name: 'Ghee Podi Masala Dosa' }],
    totalPaise: 41580,
    status: 'DELIVERED',
    date: '22 Nov, 1:15 PM',
  },
];

export function AccountHub() {
  const { user, setSession, logout } = useAuth();
  const { addItem } = useCart();
  const { hasRatedOrder } = useLiveRatings();
  const router = useRouter();
  const [ratingTarget, setRatingTarget] = useState<{
    orderId: string;
    restaurantId: string;
    restaurantName: string;
    dishes: RateableDish[];
  } | null>(null);
  const [billOrder, setBillOrder] = useState<OrderBillDetails | null>(null);
  const [tab, setTab] = useState<'orders' | 'payments' | 'addresses' | 'favorites' | 'settings' | 'support'>('orders');
  const [smsRecommendations, setSmsRecommendations] = useState(true);
  const [liveOrderPush, setLiveOrderPush] = useState(true);
  const [savedCards, setSavedCards] = useState([
    { id: 'card-1', bank: 'HDFC Bank', last4: '6287', network: 'Mastercard' },
    { id: 'card-2', bank: 'SBI', last4: '7761', network: 'Visa' },
  ]);
  const [addingCard, setAddingCard] = useState(false);
  const [newBank, setNewBank] = useState('');
  const [newLast4, setNewLast4] = useState('');
  const [linkedWallets, setLinkedWallets] = useState<Record<string, boolean>>({
    PhonePe: false,
    'Google Pay': true,
    MobiKwik: false,
  });
  const [addresses, setAddresses] = useState([
    { id: 'addr-1', label: 'Home', text: '42 Indiranagar 100 Feet Rd, Bengaluru' },
    { id: 'addr-2', label: 'Work', text: '12 Church Street, Bengaluru' },
  ]);
  const [newAddress, setNewAddress] = useState('');
  const [newAddressLabel, setNewAddressLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [editingAddrText, setEditingAddrText] = useState('');
  const [ticketMessage, setTicketMessage] = useState('');
  const [ticketSubmitted, setTicketSubmitted] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [liveActiveOrders, setLiveActiveOrders] = useState<CustomerSyncedOrder[]>([]);

  useEffect(() => {
    try {
      const qTab = new URLSearchParams(window.location.search).get('tab');
      if (
        qTab === 'orders' ||
        qTab === 'payments' ||
        qTab === 'addresses' ||
        qTab === 'favorites' ||
        qTab === 'settings' ||
        qTab === 'support'
      ) {
        setTab(qTab);
      }
    } catch {
      // Ignore URL errors
    }
    let active = true;
    const poll = () => {
      fetch('/api/orders-sync', { cache: 'no-store' })
        .then((r) => r.json())
        .then((d: { orders?: CustomerSyncedOrder[] }) => {
          if (!active || !Array.isArray(d.orders)) return;
          setLiveActiveOrders(
            d.orders.filter(
              (o) =>
                o.status === 'PLACED' ||
                o.status === 'PREPARING' ||
                o.status === 'READY_FOR_PICKUP' ||
                o.status === 'OUT_FOR_DELIVERY',
            ),
          );
        })
        .catch(() => undefined);
    };
    poll();
    const timer = setInterval(poll, 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const handleReorder = (restaurantId: string) => {
    const store = DEMO_RESTAURANTS.find((r) => r.id === restaurantId);
    const firstItem = store?.categories[0]?.items[0];
    if (!store || !firstItem) return;
    addItem({ restaurantId: store.id, restaurantName: store.name, item: firstItem });
    router.push('/checkout');
  };

  if (!user) {
    return (
      <AuthPortalCard
        role="CUSTOMER"
        title="GlassBite"
        subtitle="Hot meals, right at your door."
        onAuthenticated={(u, token) => {
          setSession({ ...u, avatarUrl: null, isPhoneVerified: true }, token);
          router.replace('/');
        }}
      />
    );
  }

  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { id: 'orders', label: 'Orders & Reorder', shortLabel: 'Orders', Icon: Package },
    { id: 'payments', label: 'Payments', shortLabel: 'Payments', Icon: CreditCard },
    { id: 'addresses', label: 'Saved Addresses', shortLabel: 'Addresses', Icon: MapPin },
    { id: 'favorites', label: 'Favorites', shortLabel: 'Favorites', Icon: Heart },
    { id: 'settings', label: 'Settings', shortLabel: 'Settings', Icon: Settings },
    { id: 'support', label: 'Customer Support', shortLabel: 'Support', Icon: HelpCircle },
  ] as const;

  return (
    <div className="grid w-full min-w-0 gap-4 sm:gap-6 lg:grid-cols-[290px_1fr]">
      {/* Left Sidebar Profile + Navigation */}
      <aside className="flex min-w-0 flex-col gap-3 sm:gap-4">
        <GlassCard className="flex items-center gap-3 p-4 sm:gap-3.5 sm:p-5">
          {user.avatarUrl && !avatarFailed ? (
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-white/15 sm:h-12 sm:w-12"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-xs font-extrabold text-white shadow-md shadow-blue-500/25 sm:h-12 sm:w-12 sm:text-sm">
              {initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-extrabold sm:text-base">{user.name}</h1>
            <p className="truncate text-[11px] text-[var(--text-secondary)] sm:text-xs">
              {user.email}
            </p>
            <span className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-500 sm:text-[11px]">
              <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              Verified Account
            </span>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            aria-label="Sign Out"
            className="liquid-glass inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-red-500 cursor-pointer active:scale-95 lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </GlassCard>

        {/* Appearance Preference (Light / Dark / System) */}
        <GlassCard className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5">
          <div>
            <p className="text-xs font-bold">Appearance</p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Light, Dark, or System theme
            </p>
          </div>
          <ThemeToggle />
        </GlassCard>

        {/* Mobile / Tablet Horizontal Segmented Pills (< 1024px) */}
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {navItems.map(({ id, shortLabel, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold cursor-pointer transition active:scale-95 ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'liquid-glass text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {shortLabel}
              </button>
            );
          })}
        </div>

        {/* Desktop Vertical Sidebar Navigation (>= 1024px) */}
        <GlassCard className="hidden lg:flex flex-col gap-1 p-2.5">
          {navItems.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold cursor-pointer transition ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="h-4 w-4" />
                  {label}
                </span>
                <ChevronRight className="h-4 w-4 opacity-70" />
              </button>
            );
          })}

          <div className="my-1.5 h-px bg-black/10 dark:bg-white/10" />

          <button
            type="button"
            onClick={() => void logout()}
            className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-red-500 cursor-pointer hover:bg-red-500/10 transition"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </GlassCard>
      </aside>

      {/* Right Workspace Content */}
      <section className="flex min-w-0 flex-col gap-4">
        {tab === 'orders' && (
          <>
            {liveActiveOrders.length > 0 && (
              <div className="space-y-3">
                <h2 className="text-xl font-extrabold tracking-tight">
                  Live Active Orders
                </h2>
                {liveActiveOrders.map((act) => (
                  <GlassCard
                    key={act.id}
                    className="flex flex-wrap items-center justify-between gap-3 border border-[var(--accent)]/30"
                  >
                    <div>
                      <p className="text-xs font-bold text-[var(--accent)]">
                        {act.status === 'PREPARING'
                          ? 'Food is Cooking (10–20 mins)'
                          : act.status === 'READY_FOR_PICKUP'
                            ? 'Cooking Done • Waiting for Rider'
                            : act.status === 'OUT_FOR_DELIVERY'
                              ? 'Handed Over to Rider • On the Way'
                              : 'Order Placed'}
                      </p>
                      <h3 className="mt-0.5 text-sm font-extrabold">
                        {act.restaurantName} • {act.orderNumber}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {act.itemsSummary}
                      </p>
                    </div>
                    <div className="flex w-full items-center gap-2 sm:w-auto">
                      <SpringButton
                        variant="glass"
                        onClick={() =>
                          setBillOrder({
                            orderNumber: act.orderNumber,
                            restaurantName: act.restaurantName,
                            itemsSummary: act.itemsSummary,
                            totalPaise: act.totalPaise,
                            paymentMethod: act.paymentMethod,
                          })
                        }
                        className="flex-1 sm:flex-initial"
                      >
                        View Details
                      </SpringButton>
                      <Link href={`/orders/${act.orderNumber}`} className="flex-1 sm:flex-initial">
                        <SpringButton className="w-full sm:w-auto">Track Live</SpringButton>
                      </Link>
                    </div>
                  </GlassCard>
                ))}
              </div>
            )}

            <h2 className="text-xl font-extrabold tracking-tight">Past Orders</h2>
            <div className="flex w-full min-w-0 flex-col gap-4">
              {PAST_ORDERS.map((ord) => (
                <GlassCard key={ord.id} className="flex w-full min-w-0 flex-col gap-3.5">
                  {/* Top Row: Photo + Info + Delivered Stamp */}
                  <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div className="flex min-w-0 items-start gap-3.5">
                      <img
                        src={ord.imageUrl}
                        alt={ord.restaurantName}
                        className="h-16 w-20 shrink-0 rounded-2xl object-cover sm:h-20 sm:w-28"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-base font-extrabold">
                          {ord.restaurantName}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {ord.area}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                          ORDER #{ord.id} | {ord.date}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setBillOrder({
                              orderNumber: ord.id,
                              restaurantName: ord.restaurantName,
                              itemsSummary: ord.itemsText,
                              totalPaise: ord.totalPaise,
                              dateLabel: ord.date,
                            })
                          }
                          className="mt-1.5 inline-block text-[11px] font-extrabold uppercase tracking-wider text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          View Details
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] sm:shrink-0">
                      <span>Delivered • {ord.date}</span>
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>

                  {/* Dashed Divider + Items & Total Paid */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-black/15 pt-3 text-xs dark:border-white/15">
                    <span className="font-medium">{ord.itemsText}</span>
                    <span className="font-bold">
                      Total Paid: ₹{(ord.totalPaise / 100).toFixed(2)}
                    </span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                    <SpringButton onClick={() => handleReorder(ord.restaurantId)}>
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reorder
                    </SpringButton>
                    <SpringButton
                      variant="glass"
                      onClick={() =>
                        setRatingTarget({
                          orderId: ord.id,
                          restaurantId: ord.restaurantId,
                          restaurantName: ord.restaurantName,
                          dishes: ord.dishes,
                        })
                      }
                    >
                      <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                      {hasRatedOrder(ord.id) ? 'Rated' : 'Rate Dish'}
                    </SpringButton>
                    <SpringButton
                      variant="glass"
                      onClick={() => setTab('support')}
                    >
                      Help
                    </SpringButton>
                  </div>
                </GlassCard>
              ))}
            </div>
          </>
        )}

        {tab === 'payments' && (
          <>
            <h2 className="text-xl font-extrabold tracking-tight">Payments</h2>

            {/* Saved Cards */}
            <GlassCard className="flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Saved Cards
              </h3>
              <div className="divide-y divide-black/5 dark:divide-white/10">
                {savedCards.map((card) => (
                  <div
                    key={card.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)]/12 text-[var(--accent)]">
                        <CreditCard className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">{card.bank}</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {card.network} •••• {card.last4}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSavedCards((prev) => prev.filter((c) => c.id !== card.id))
                      }
                      className="text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              {addingCard ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const digits = newLast4.replace(/\D/g, '').slice(-4);
                    if (!newBank.trim() || digits.length !== 4) return;
                    setSavedCards((prev) => [
                      ...prev,
                      {
                        id: `card-${Date.now()}`,
                        bank: newBank.trim(),
                        last4: digits,
                        network: 'Visa',
                      },
                    ]);
                    setNewBank('');
                    setNewLast4('');
                    setAddingCard(false);
                  }}
                  className="flex flex-wrap gap-2 border-t border-black/5 pt-3 dark:border-white/10"
                >
                  <input
                    type="text"
                    required
                    value={newBank}
                    onChange={(e) => setNewBank(e.target.value)}
                    placeholder="Bank name (e.g. ICICI Bank)"
                    className="min-w-[160px] flex-1 rounded-full bg-black/5 px-4 py-2 text-xs outline-none dark:bg-white/10"
                  />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={newLast4}
                    onChange={(e) => setNewLast4(e.target.value.replace(/\D/g, ''))}
                    placeholder="Last 4 digits"
                    className="w-28 rounded-full bg-black/5 px-4 py-2 text-xs outline-none dark:bg-white/10"
                  />
                  <SpringButton type="submit">Save Card</SpringButton>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingCard(true)}
                  className="inline-flex w-fit items-center gap-2 pt-1 text-xs font-bold text-[var(--accent)] hover:underline cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add new card
                </button>
              )}
            </GlassCard>

            {/* UPI & Wallets */}
            <GlassCard className="flex flex-col gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                UPI &amp; Wallets
              </h3>
              <div className="divide-y divide-black/5 dark:divide-white/10">
                {Object.entries(linkedWallets).map(([wallet, linked]) => (
                  <div
                    key={wallet}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/5 text-[var(--accent)] dark:bg-white/10">
                        <Wallet className="h-4 w-4" />
                      </div>
                      <span className="text-sm font-bold">{wallet}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setLinkedWallets((prev) => ({
                          ...prev,
                          [wallet]: !prev[wallet],
                        }))
                      }
                      className={`text-xs font-bold cursor-pointer ${
                        linked ? 'text-emerald-500' : 'text-[var(--accent)] hover:underline'
                      }`}
                    >
                      {linked ? 'Linked' : 'Link Account'}
                    </button>
                  </div>
                ))}
              </div>
            </GlassCard>
          </>
        )}

        {tab === 'addresses' && (
          <>
            <h2 className="text-xl font-extrabold tracking-tight">Manage Addresses</h2>
            <GlassCard>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newAddress.trim()) return;
                  setAddresses((prev) => [
                    ...prev,
                    {
                      id: `addr-${Date.now()}`,
                      label: newAddressLabel,
                      text: newAddress.trim(),
                    },
                  ]);
                  setNewAddress('');
                }}
                className="flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {(['Home', 'Work', 'Other'] as const).map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setNewAddressLabel(lbl)}
                      className={`rounded-full px-3.5 py-1 text-xs font-semibold cursor-pointer transition ${
                        newAddressLabel === lbl
                          ? 'bg-[var(--accent)] text-white'
                          : 'bg-black/5 text-[var(--text-secondary)] dark:bg-white/10'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newAddress}
                    onChange={(e) => setNewAddress(e.target.value)}
                    placeholder="Add new delivery address..."
                    className="min-w-[200px] flex-1 rounded-full bg-black/5 px-4 py-2 text-sm outline-none dark:bg-white/10"
                  />
                  <SpringButton type="submit">
                    <Plus className="h-4 w-4" /> Save Address
                  </SpringButton>
                </div>
              </form>
            </GlassCard>

            <div className="grid gap-4 sm:grid-cols-2">
              {addresses.map((a) => {
                const AddrIcon =
                  a.label === 'Home'
                    ? Home
                    : a.label === 'Work'
                      ? Briefcase
                      : MapPin;
                const isEditing = editingAddrId === a.id;

                return (
                  <GlassCard key={a.id} className="flex flex-col justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)]/12 text-[var(--accent)]">
                        <AddrIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold">{a.label}</p>
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (!editingAddrText.trim()) return;
                              setAddresses((prev) =>
                                prev.map((x) =>
                                  x.id === a.id
                                    ? { ...x, text: editingAddrText.trim() }
                                    : x,
                                ),
                              );
                              setEditingAddrId(null);
                            }}
                            className="mt-1.5 flex flex-col gap-2"
                          >
                            <input
                              type="text"
                              value={editingAddrText}
                              onChange={(e) => setEditingAddrText(e.target.value)}
                              className="w-full rounded-xl bg-black/5 px-3 py-1.5 text-xs outline-none dark:bg-white/10"
                            />
                            <div className="flex gap-2">
                              <button
                                type="submit"
                                className="text-[11px] font-extrabold uppercase text-[var(--accent)] cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAddrId(null)}
                                className="text-[11px] font-bold uppercase text-[var(--text-secondary)] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {a.text}
                          </p>
                        )}
                      </div>
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-5 pl-12 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingAddrId(a.id);
                            setEditingAddrText(a.text);
                          }}
                          className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent)] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAddresses((prev) => prev.filter((x) => x.id !== a.id))
                          }
                          className="text-xs font-extrabold uppercase tracking-wider text-red-500 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </GlassCard>
                );
              })}
            </div>
          </>
        )}

        {tab === 'favorites' && (
          <>
            <h2 className="text-xl font-extrabold tracking-tight">Favorite Restaurants</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {DEMO_RESTAURANTS.slice(0, 2).map((r) => (
                <Link key={r.id} href={`/restaurants/${r.id}`}>
                  <GlassCard interactive className="flex items-center gap-4">
                    <img
                      src={r.imageUrl}
                      alt={r.name}
                      className="h-16 w-16 rounded-2xl object-cover"
                    />
                    <div>
                      <h3 className="font-bold">{r.name}</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {r.area} • {r.etaMins} mins
                      </p>
                    </div>
                  </GlassCard>
                </Link>
              ))}
            </div>
          </>
        )}

        {tab === 'settings' && (
          <>
            <h2 className="text-xl font-extrabold tracking-tight">
              Preferences &amp; Settings
            </h2>

            <GlassCard className="text-xs text-[var(--text-secondary)]">
              Order related SMS cannot be disabled as they are critical to provide
              service.
            </GlassCard>

            <GlassCard className="flex flex-col divide-y divide-black/5 dark:divide-white/10">
              <div className="flex items-center justify-between gap-4 pb-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    Recommendations &amp; Reminders
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Keep this on to receive offer recommendations &amp; timely
                    reminders based on your interests
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={smsRecommendations}
                  onClick={() => setSmsRecommendations((v) => !v)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition cursor-pointer ${
                    smsRecommendations
                      ? 'bg-[var(--accent)]'
                      : 'bg-black/15 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                      smsRecommendations ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4 pt-3.5">
                <div className="min-w-0">
                  <p className="text-sm font-bold">
                    Live Order &amp; Delivery Alerts
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                    Instant alerts when your food is cooking, ready, or handed
                    over to the rider
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={liveOrderPush}
                  onClick={() => setLiveOrderPush((v) => !v)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition cursor-pointer ${
                    liveOrderPush
                      ? 'bg-[var(--accent)]'
                      : 'bg-black/15 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                      liveOrderPush ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </GlassCard>
          </>
        )}

        {tab === 'support' && (
          <>
            <h2 className="text-xl font-extrabold tracking-tight">24/7 Customer Support</h2>
            <GlassCard className="flex flex-col gap-4">
              <div className="flex flex-wrap gap-2">
                {['Missing item', 'Late delivery', 'Razorpay refund'].map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setTicketMessage(`Help with: ${topic} — `)}
                    className="rounded-full bg-black/5 px-3 py-1.5 text-xs font-semibold cursor-pointer dark:bg-white/10"
                  >
                    {topic}
                  </button>
                ))}
              </div>
              {ticketSubmitted ? (
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-500">
                  <CheckCircle2 className="h-5 w-5" />
                  Support ticket #SUP-4091 created. Our team will respond within 5 mins.
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!ticketMessage.trim()) return;
                    setTicketSubmitted(true);
                  }}
                  className="flex flex-col gap-3"
                >
                  <textarea
                    rows={3}
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Describe your order issue or refund request..."
                    className="rounded-2xl bg-black/5 p-3.5 text-sm outline-none focus:ring-2 focus:ring-[var(--accent)] dark:bg-white/10"
                  />
                  <SpringButton type="submit" className="w-fit">
                    Submit Support Ticket
                  </SpringButton>
                </form>
              )}
            </GlassCard>
          </>
        )}
      </section>

      {ratingTarget && (
        <RateOrderSheet
          open={Boolean(ratingTarget)}
          onClose={() => setRatingTarget(null)}
          orderId={ratingTarget.orderId}
          restaurantId={ratingTarget.restaurantId}
          restaurantName={ratingTarget.restaurantName}
          dishes={ratingTarget.dishes}
        />
      )}

      <OrderDetailsSheet
        open={Boolean(billOrder)}
        onClose={() => setBillOrder(null)}
        order={billOrder}
      />
    </div>
  );
}
