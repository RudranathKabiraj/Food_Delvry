'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ChevronDown,
  CreditCard,
  Heart,
  LogOut,
  MapPin,
  Package,
  Search,
  Percent,
  Settings,
  ShoppingBag,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AuthPortalCard, MobileBottomSheet } from '@food-delvry/ui';
import { useAuth } from '@/features/auth/AuthContext';
import { useCart } from '@/features/customer/CartContext';
import { useLocation } from '@/features/customer/LocationContext';
import { LocationPickerPanel } from '@/features/customer/LocationPickerPanel';

export function CustomerHeader() {
  const { user, setSession, logout } = useAuth();
  const { itemCount } = useCart();
  const { location: selectedLoc } = useLocation();
  const pathname = usePathname();
  const [locationOpen, setLocationOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!loginOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLoginOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [loginOpen]);

  const firstName = user?.name?.split(' ')[0];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-black/5 bg-[var(--glass-bg)] backdrop-blur-2xl dark:border-white/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-6">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
                <UtensilsCrossed className="h-4 w-4" />
              </div>
              <span className="hidden text-lg font-extrabold tracking-tight sm:inline">
                GlassBite
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setLocationOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={locationOpen}
              className="flex min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1.5 text-left text-xs font-semibold transition hover:bg-black/5 sm:text-sm dark:hover:bg-white/10 cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <span className="truncate font-bold">{selectedLoc.area}</span>
              <span className="hidden truncate font-normal text-[var(--text-secondary)] lg:inline">
                {selectedLoc.city}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[var(--text-secondary)]" />
            </button>
          </div>

          <nav className="flex shrink-0 items-center gap-4 text-[13px] font-semibold sm:gap-7 lg:gap-9">
            <Link
              href="/search"
              className={`hidden items-center gap-1.5 py-2 transition hover:text-[var(--text-primary)] sm:inline-flex ${
                pathname === '/search'
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Search className="h-4 w-4" />
              <span className="hidden md:inline">Search</span>
            </Link>

            <Link
              href="/offers"
              className={`hidden items-center gap-1.5 py-2 transition hover:text-[var(--text-primary)] lg:inline-flex ${
                pathname === '/offers'
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Percent className="h-4 w-4" />
              <span>Offers</span>
              <span className="rounded-full bg-[var(--accent)]/12 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[var(--accent)]">
                New
              </span>
            </Link>

            {user ? (
              <div
                className="relative hidden sm:inline-flex"
                onMouseEnter={() => setAccountMenuOpen(true)}
                onMouseLeave={() => setAccountMenuOpen(false)}
              >
                <Link
                  href="/account"
                  className={`inline-flex items-center gap-1.5 py-2 transition hover:text-[var(--text-primary)] ${
                    pathname === '/account'
                      ? 'text-[var(--accent)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  <User className="h-4 w-4" />
                  <span className="hidden max-w-[100px] truncate md:inline">
                    {firstName ?? 'Account'}
                  </span>
                </Link>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Account menu"
                    className="absolute left-1/2 top-full z-50 w-48 -translate-x-1/2 rounded-xl border border-black/10 bg-white/95 p-1.5 shadow-[0_16px_40px_rgba(0,0,0,0.22)] backdrop-blur-2xl dark:border-white/12 dark:bg-[#1c1c1e]/95 dark:shadow-[0_20px_48px_rgba(0,0,0,0.6)]"
                  >
                    {[
                      { href: '/account', label: 'Profile', Icon: User },
                      { href: '/account?tab=orders', label: 'Orders', Icon: Package },
                      { href: '/account?tab=payments', label: 'Payments', Icon: CreditCard },
                      { href: '/account?tab=addresses', label: 'Saved Addresses', Icon: MapPin },
                      { href: '/account?tab=favorites', label: 'Favourites', Icon: Heart },
                      { href: '/account?tab=settings', label: 'Settings', Icon: Settings },
                    ].map(({ href, label, Icon }) => (
                      <Link
                        key={href}
                        href={href}
                        onClick={() => setAccountMenuOpen(false)}
                        className="group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--accent)] hover:text-white"
                      >
                        <Icon className="h-3.5 w-3.5 text-[var(--text-secondary)] group-hover:text-white" />
                        {label}
                      </Link>
                    ))}
                    <div className="my-1 border-t border-black/8 dark:border-white/10" />
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        void logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-medium text-red-500 transition-colors cursor-pointer hover:bg-red-500 hover:text-white"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Logout
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setLoginOpen(true)}
                className="hidden items-center gap-1.5 py-2 text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] sm:inline-flex cursor-pointer"
              >
                <User className="h-4 w-4" />
                <span>Sign In</span>
              </button>
            )}

            <Link
              href="/checkout"
              className={`hidden items-center gap-1.5 py-2 transition hover:text-[var(--text-primary)] sm:inline-flex ${
                pathname === '/checkout'
                  ? 'text-[var(--accent)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              <span>Cart</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[11px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>
          </nav>
        </div>
      </header>

      <LocationPickerPanel
        open={locationOpen}
        onClose={() => setLocationOpen(false)}
      />

      {isMobile ? (
        <MobileBottomSheet
          open={loginOpen}
          onClose={() => setLoginOpen(false)}
          title="Sign In"
        >
          <AuthPortalCard
            role="CUSTOMER"
            title="GlassBite"
            subtitle="Hot meals, right at your door."
            bare
            onAuthenticated={(u, token) => {
              setSession({ ...u, avatarUrl: null, isPhoneVerified: true }, token);
              setLoginOpen(false);
            }}
          />
        </MobileBottomSheet>
      ) : (
        typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {loginOpen && (
              <div className="fixed inset-0 z-[9999] flex justify-end">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: prefersReduced ? 0.08 : 0.22 }}
                  onClick={() => setLoginOpen(false)}
                  className="fixed inset-0 bg-black/45 backdrop-blur-sm"
                />
                <motion.aside
                  role="dialog"
                  aria-modal="true"
                  aria-label="Sign in"
                  initial={prefersReduced ? { opacity: 0 } : { x: '100%' }}
                  animate={prefersReduced ? { opacity: 1 } : { x: 0 }}
                  exit={prefersReduced ? { opacity: 0 } : { x: '100%' }}
                  transition={{
                    duration: prefersReduced ? 0.08 : 0.28,
                    ease: [0.32, 0.72, 0, 1],
                  }}
                  className="relative z-10 flex h-full w-full max-w-md flex-col gap-5 overflow-y-auto border-l border-black/10 bg-white/95 p-6 shadow-2xl backdrop-blur-2xl dark:border-white/12 dark:bg-[#1c1c1e]/95"
                >
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setLoginOpen(false)}
                      aria-label="Close sign in"
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-black/8 hover:bg-black/14 dark:bg-white/12 dark:hover:bg-white/20 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <AuthPortalCard
                    role="CUSTOMER"
                    title="GlassBite"
                    subtitle="Hot meals, right at your door."
                    bare
                    onAuthenticated={(u, token) => {
                      setSession(
                        { ...u, avatarUrl: null, isPhoneVerified: true },
                        token,
                      );
                      setLoginOpen(false);
                    }}
                  />
                </motion.aside>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )
      )}
    </>
  );
}
