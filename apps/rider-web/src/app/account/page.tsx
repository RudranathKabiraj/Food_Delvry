'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bike,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import {
  AuthPortalCard,
  DesktopSmoothScroll,
  GlassCard,
  ThemeToggle,
  type PortalUser,
} from '@food-delvry/ui';

export default function RiderAccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<PortalUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('glassbite_rider_user');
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
      window.localStorage.setItem('glassbite_rider_user', JSON.stringify(nextUser));
      window.localStorage.setItem('glassbite_rider_token', token);
    } catch {
      // Ignore storage restrictions
    }
    setUser(nextUser);
    router.replace('/');
  };

  const handleSignOut = () => {
    try {
      window.localStorage.removeItem('glassbite_rider_user');
      window.localStorage.removeItem('glassbite_rider_token');
    } catch {
      // Ignore storage restrictions
    }
    setUser(null);
  };

  const initials = (user?.name ?? 'GR')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-dvh pb-16">
      <DesktopSmoothScroll />

      <header className="sticky top-0 z-30 border-b border-black/5 bg-[var(--glass-bg)] backdrop-blur-2xl dark:border-white/10">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-3.5 sm:h-20 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              className="liquid-glass flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:opacity-90"
              aria-label="Back to Rider Portal"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <h1 className="truncate text-sm font-extrabold tracking-tight sm:text-lg">
              Rider Account
            </h1>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-3.5 pt-6 sm:px-6 sm:pt-8">
        {!hydrated ? null : !user ? (
          <div className="mx-auto max-w-md py-2 sm:py-8">
            <AuthPortalCard
              role="RIDER"
              title="GlassBite Rider"
              subtitle="Sign in or register as a delivery partner."
              onAuthenticated={handleAuthenticated}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <GlassCard className="flex flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
              <div className="flex flex-col items-center gap-3 sm:flex-row">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0a84ff] to-[#5e5ce6] text-lg font-extrabold text-white shadow-md shadow-blue-500/25">
                  {initials}
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold">{user.name}</h2>
                  <p className="text-xs text-[var(--text-secondary)]">{user.email}</p>
                  <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Verified Delivery Partner
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSignOut}
                className="liquid-glass hidden sm:inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-red-500 cursor-pointer hover:bg-red-500/10"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </GlassCard>

            <GlassCard className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/5">
                <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Vehicle Registration
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold">
                  <Bike className="h-4 w-4 text-[var(--accent)]" />
                  KA-01-AB-1234
                </p>
              </div>
              <div className="rounded-2xl bg-black/5 p-3.5 dark:bg-white/5">
                <p className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Active Zone
                </p>
                <p className="mt-1 text-sm font-bold">Indiranagar &amp; Church Street</p>
              </div>
            </GlassCard>

            <GlassCard className="flex items-center justify-between gap-3 px-4 py-3">
              <div>
                <p className="text-xs font-bold">Appearance</p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Light, Dark, or System theme
                </p>
              </div>
              <ThemeToggle />
            </GlassCard>

            <button
              type="button"
              onClick={handleSignOut}
              className="liquid-glass flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-red-500 cursor-pointer active:scale-[0.98] transition sm:hidden"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
