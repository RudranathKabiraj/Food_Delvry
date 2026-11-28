'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  CreditCard,
  LogOut,
  ShieldCheck,
  Store,
  Users,
} from 'lucide-react';
import {
  AuthPortalCard,
  DesktopSmoothScroll,
  GlassCard,
  ThemeToggle,
  type PortalUser,
} from '@food-delvry/ui';

type AccountSection = 'restaurant' | 'payouts' | 'staff';

export default function PartnerAccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [section, setSection] = useState<AccountSection>('restaurant');

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('glassbite_partner_user');
      if (raw) {
        setUser(JSON.parse(raw) as PortalUser);
      }
    } catch {
      // Ignore storage restrictions
    } finally {
      setHydrated(true);
    }
  }, []);

  const handleAuthenticated = (nextUser: PortalUser, token: string) => {
    try {
      window.localStorage.setItem('glassbite_partner_user', JSON.stringify(nextUser));
      window.localStorage.setItem('glassbite_partner_token', token);
    } catch {
      // Ignore storage restrictions
    }
    setUser(nextUser);
    router.replace('/');
  };

  const handleSignOut = () => {
    try {
      window.localStorage.removeItem('glassbite_partner_user');
      window.localStorage.removeItem('glassbite_partner_token');
    } catch {
      // Ignore storage restrictions
    }
    setUser(null);
  };

  const initials = (user?.name ?? 'GP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const navItems = [
    { id: 'restaurant' as const, label: 'Restaurant Profile', Icon: Building2 },
    { id: 'payouts' as const, label: 'Bank & Payouts', Icon: CreditCard },
    { id: 'staff' as const, label: 'Cashier & Staff', Icon: Users },
  ];

  return (
    <div className="min-h-dvh pb-28 sm:pb-16">
      <DesktopSmoothScroll />

      <header className="sticky top-0 z-30 border-b border-black/5 bg-[var(--glass-bg)] backdrop-blur-2xl dark:border-white/10">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3.5 sm:h-20 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="liquid-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:opacity-90"
              aria-label="Back to Dashboard"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-lg">
                Partner Account
              </h1>
              <p className="hidden text-[11px] text-[var(--text-secondary)] sm:block">
                Glasshouse Bistro • Account &amp; Payout Settings
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3.5 pt-5 sm:px-6 sm:pt-8">
        {!hydrated ? null : !user ? (
          <div className="mx-auto max-w-md py-2 sm:py-8">
            <AuthPortalCard
              role="SHOPKEEPER"
              title="GlassBite Partner"
              subtitle="Sign in or register your restaurant."
              onAuthenticated={handleAuthenticated}
            />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
            {/* Profile & Navigation (iOS Grouped on Mobile, Sidebar on Desktop) */}
            <aside className="flex flex-col gap-4">
              <GlassCard className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:text-left">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-lg font-extrabold text-white shadow-md shadow-blue-500/25 sm:h-12 sm:w-12 sm:text-sm">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-lg font-extrabold sm:text-base">
                    {user.name}
                  </h2>
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {user.email}
                  </p>
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Partner ({user.role})
                  </span>
                </div>
              </GlassCard>

              <GlassCard className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="text-xs font-bold">Appearance</p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Light, Dark, or System
                  </p>
                </div>
                <ThemeToggle />
              </GlassCard>

              {/* Mobile Segmented Pills (< 640px) */}
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1 lg:hidden">
                {navItems.map(({ id, label, Icon }) => {
                  const active = section === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSection(id)}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer transition ${
                        active
                          ? 'bg-[var(--accent)] text-white shadow-sm'
                          : 'liquid-glass text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {label}
                    </button>
                  );
                })}
              </div>

              {/* Desktop Sidebar Nav (>= 1024px) */}
              <GlassCard className="hidden lg:flex flex-col gap-1 p-2.5">
                {navItems.map(({ id, label, Icon }) => {
                  const active = section === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setSection(id)}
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
                <div className="my-1.5 border-t border-black/5 dark:border-white/10" />
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold text-red-500 cursor-pointer hover:bg-red-500/10 transition"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </GlassCard>
            </aside>

            {/* Right Detail Workspace */}
            <section className="flex flex-col gap-4">
              {section === 'restaurant' && (
                <GlassCard className="flex flex-col gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)]/15 text-[var(--accent)]">
                      <Store className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-extrabold">Glasshouse Bistro</h3>
                      <p className="text-xs text-[var(--text-secondary)]">
                        12 Church Street, Bengaluru • Partner ID: GB-PARTNER-01
                      </p>
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/5">
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        Owner Name
                      </p>
                      <p className="mt-1 text-sm font-bold">{user.name}</p>
                    </div>
                    <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/5">
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        Registered Email
                      </p>
                      <p className="mt-1 truncate text-sm font-bold">{user.email}</p>
                    </div>
                    <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/5">
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        FSSAI License
                      </p>
                      <p className="mt-1 text-sm font-bold">11223344000891 • Active</p>
                    </div>
                    <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/5">
                      <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        Platform Commission
                      </p>
                      <p className="mt-1 text-sm font-bold">15.0% Standard Partner</p>
                    </div>
                  </div>
                </GlassCard>
              )}

              {section === 'payouts' && (
                <GlassCard className="flex flex-col gap-3">
                  <h3 className="text-base font-extrabold">Settlement Bank Account</h3>
                  <div className="rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                    <p className="text-xs text-[var(--text-secondary)]">
                      Primary Payout Bank
                    </p>
                    <p className="mt-1 text-sm font-bold">HDFC Bank •••• 4829 (IFSC: HDFC0000142)</p>
                    <p className="mt-1 text-xs text-emerald-500 font-semibold">
                      Instant Daily Settlement Enabled
                    </p>
                  </div>
                </GlassCard>
              )}

              {section === 'staff' && (
                <GlassCard className="flex flex-col gap-3">
                  <h3 className="text-base font-extrabold">Cashier &amp; Kitchen Access</h3>
                  <div className="rounded-2xl bg-black/5 p-4 dark:bg-white/5">
                    <p className="text-sm font-bold">{user.name} (Owner / Admin)</p>
                    <p className="text-xs text-[var(--text-secondary)]">{user.email}</p>
                  </div>
                </GlassCard>
              )}

              {/* Mobile / Tablet Sign Out Button at Bottom */}
              <button
                type="button"
                onClick={handleSignOut}
                className="liquid-glass flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-red-500 cursor-pointer active:scale-[0.98] transition lg:hidden"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
