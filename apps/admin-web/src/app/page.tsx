'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bike,
  CheckCircle2,
  ClipboardList,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Store,
  Users,
  XCircle,
} from 'lucide-react';
import { GlassCard, ThemeToggle } from '@food-delvry/ui';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface OverviewStats {
  totalUsers: number;
  totalCustomers: number;
  totalPartners: number;
  totalRiders: number;
  pendingRestaurants: number;
  pendingRiders: number;
  totalOrders: number;
}

interface RecentOrder {
  id: string;
  orderNumber: string;
  totalPaise: number;
  orderStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  customer: { name: string; phone: string | null; email: string };
  restaurant: { name: string };
}

interface RestaurantKyc {
  id: string;
  name: string;
  address: string;
  fssaiNumber: string | null;
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  isOpen: boolean;
  createdAt: string;
  owner: { id: string; name: string; email: string; phone: string | null };
}

interface RiderKyc {
  id: string;
  vehicleType: string;
  vehicleNumber: string;
  isOnline: boolean;
  kycStatus: 'PENDING' | 'APPROVED' | 'REJECTED';
  codCashInHandPaise: number;
  createdAt: string;
  user: { id: string; name: string; email: string; phone: string | null };
}

interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  isPhoneVerified: boolean;
  isCodBlocked: boolean;
  createdAt: string;
}

type AdminTab = 'partners' | 'riders' | 'users' | 'orders';

function kycBadgeClass(status: 'PENDING' | 'APPROVED' | 'REJECTED') {
  if (status === 'APPROVED') {
    return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400';
  }
  if (status === 'REJECTED') {
    return 'bg-red-500/15 text-red-600 dark:text-red-400';
  }
  return 'bg-amber-500/15 text-amber-600 dark:text-amber-400';
}

export default function AdminPortalPage() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const [email, setEmail] = useState('admin@glassbite.in');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('partners');
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantKyc[]>([]);
  const [riders, setRiders] = useState<RiderKyc[]>([]);
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadAdminData = useCallback(async (token: string) => {
    setLoadingData(true);
    setActionError(null);
    const headers = { Authorization: `Bearer ${token}` };
    try {
      const [ovRes, restRes, riderRes, usersRes] = await Promise.all([
        fetch(`${API_BASE}/admin/overview`, { headers }),
        fetch(`${API_BASE}/admin/restaurants`, { headers }),
        fetch(`${API_BASE}/admin/riders`, { headers }),
        fetch(`${API_BASE}/admin/users`, { headers }),
      ]);
      if (!ovRes.ok) {
        throw new Error('Could not load admin overview');
      }
      const ov = (await ovRes.json()) as {
        stats: OverviewStats;
        recentOrders: RecentOrder[];
      };
      setStats(ov.stats);
      setRecentOrders(ov.recentOrders);
      if (restRes.ok) setRestaurants((await restRes.json()) as RestaurantKyc[]);
      if (riderRes.ok) setRiders((await riderRes.json()) as RiderKyc[]);
      if (usersRes.ok) setUsers((await usersRes.json()) as DirectoryUser[]);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to load admin data',
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          user?: AdminUser;
          accessToken?: string;
        };
        if (active && data.user?.role === 'ADMIN' && data.accessToken) {
          setAdmin(data.user);
          setAccessToken(data.accessToken);
          void loadAdminData(data.accessToken);
        }
      } catch {
        // Ignore when not logged in
      } finally {
        if (active) setCheckingSession(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [loadAdminData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role: 'ADMIN' }),
      });
      const data = (await res.json()) as {
        user?: AdminUser;
        accessToken?: string;
        message?: string;
      };
      if (!res.ok || !data.user || !data.accessToken) {
        throw new Error(data.message ?? 'Invalid admin credentials');
      }
      setAdmin(data.user);
      setAccessToken(data.accessToken);
      await loadAdminData(data.accessToken);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Sign-in failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (accessToken) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: { Authorization: `Bearer ${accessToken}` },
      }).catch(() => {});
    }
    setAdmin(null);
    setAccessToken(null);
  };

  const handleRestaurantKyc = async (
    id: string,
    kycStatus: 'APPROVED' | 'REJECTED',
  ) => {
    if (!accessToken) return;
    setBusyId(id);
    setActionError(null);
    try {
      const res = await fetch(`${API_BASE}/admin/restaurants/${id}/kyc`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ kycStatus }),
      });
      if (!res.ok) throw new Error('Failed to update restaurant KYC');
      await loadAdminData(accessToken);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleRiderKyc = async (
    id: string,
    kycStatus: 'APPROVED' | 'REJECTED',
  ) => {
    if (!accessToken) return;
    setBusyId(id);
    setActionError(null);
    try {
      const res = await fetch(`${API_BASE}/admin/riders/${id}/kyc`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ kycStatus }),
      });
      if (!res.ok) throw new Error('Failed to update rider KYC');
      await loadAdminData(accessToken);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCod = async (userId: string, nextBlocked: boolean) => {
    if (!accessToken) return;
    setBusyId(userId);
    setActionError(null);
    try {
      const res = await fetch(`${API_BASE}/admin/users/${userId}/cod-block`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ isCodBlocked: nextBlocked }),
      });
      if (!res.ok) throw new Error('Failed to update COD status');
      await loadAdminData(accessToken);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  if (checkingSession) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-6">
        <p className="text-sm font-semibold text-[var(--text-secondary)]">
          Checking admin session...
        </p>
      </main>
    );
  }

  if (!admin || !accessToken) {
    return (
      <main className="flex min-h-dvh items-center justify-center p-4">
        <GlassCard className="w-full max-w-md p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--accent)]/12 text-[var(--accent)]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight">
                  GlassBite Admin
                </h1>
                <p className="text-xs text-[var(--text-secondary)]">
                  KYC &amp; Operations Portal
                </p>
              </div>
            </div>
            <ThemeToggle />
          </div>

          <form onSubmit={(e) => void handleLogin(e)} className="mt-6 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-black/10 bg-black/5 px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent)] dark:border-white/12 dark:bg-white/5"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Password
              </label>
              <div className="mt-1 flex items-center rounded-xl border border-black/10 bg-black/5 px-3.5 py-2.5 dark:border-white/12 dark:bg-white/5">
                <Lock className="mr-2 h-4 w-4 text-[var(--text-secondary)]" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            {loginError && (
              <p role="alert" className="text-xs font-medium text-red-500">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-[var(--accent)] py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md shadow-blue-500/20 transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {loggingIn ? 'Signing in...' : 'Sign In to Admin'}
            </button>
          </form>

          {process.env.NODE_ENV !== 'production' && (
            <button
              type="button"
              onClick={() => {
                setEmail('admin@glassbite.in');
                setPassword('Admin@1234');
              }}
              className="mt-3 w-full rounded-full border border-black/10 py-2 text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)] dark:border-white/12 cursor-pointer"
            >
              Fill local dev admin (admin@glassbite.in)
            </button>
          )}
        </GlassCard>
      </main>
    );
  }

  return (
    <div className="min-h-dvh pb-12">
      <header className="sticky top-0 z-30 border-b border-black/8 bg-[var(--glass-bg)] backdrop-blur-xl dark:border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight sm:text-base">
                GlassBite Admin Console
              </h1>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Signed in as {admin.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAdminData(accessToken)}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-black/5 px-3 py-1.5 text-xs font-semibold transition hover:bg-black/10 dark:border-white/12 dark:bg-white/5 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/10 px-3 py-1.5 text-xs font-semibold text-red-500 transition hover:bg-red-500/10 dark:border-white/12 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {actionError && (
          <div
            role="alert"
            className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-xs font-semibold text-red-500"
          >
            {actionError}
          </div>
        )}

        {/* Overview KPIs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <GlassCard className="p-4">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Pending Partner KYC
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-500">
              {stats?.pendingRestaurants ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {stats?.totalPartners ?? 0} partner accounts
            </p>
          </GlassCard>

          <GlassCard className="p-4">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Pending Rider KYC
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-500">
              {stats?.pendingRiders ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {stats?.totalRiders ?? 0} rider accounts
            </p>
          </GlassCard>

          <GlassCard className="p-4">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Total Users
            </p>
            <p className="mt-1 text-2xl font-extrabold">
              {stats?.totalUsers ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {stats?.totalCustomers ?? 0} customers
            </p>
          </GlassCard>

          <GlassCard className="p-4">
            <p className="text-xs font-semibold text-[var(--text-secondary)]">
              Total Orders
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--accent)]">
              {stats?.totalOrders ?? 0}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              Across all restaurants
            </p>
          </GlassCard>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'partners', label: 'Partner KYC', icon: Store },
              { id: 'riders', label: 'Rider KYC', icon: Bike },
              { id: 'users', label: 'Users & COD', icon: Users },
              { id: 'orders', label: 'Recent Orders', icon: ClipboardList },
            ] as const
          ).map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[var(--accent)] text-white shadow-sm'
                    : 'border border-black/10 bg-black/5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] dark:border-white/12 dark:bg-white/5'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        {/* Partner KYC Table */}
        {tab === 'partners' && (
          <GlassCard className="overflow-hidden p-4 sm:p-6">
            <h2 className="text-base font-extrabold">
              Restaurant Partner KYC Queue ({restaurants.length})
            </h2>
            <div className="mt-4 space-y-3">
              {restaurants.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No restaurants registered yet.
                </p>
              ) : (
                restaurants.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-black/8 bg-black/[0.02] p-4 sm:flex-row sm:items-center dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold">{r.name}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${kycBadgeClass(r.kycStatus)}`}
                        >
                          {r.kycStatus}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Owner: {r.owner.name} • {r.owner.phone ?? r.owner.email}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Address: {r.address} • FSSAI:{' '}
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {r.fssaiNumber ?? 'Not provided'}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={busyId === r.id || r.kycStatus === 'APPROVED'}
                        onClick={() => void handleRestaurantKyc(r.id, 'APPROVED')}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-40 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id || r.kycStatus === 'REJECTED'}
                        onClick={() => void handleRestaurantKyc(r.id, 'REJECTED')}
                        className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-red-500 disabled:opacity-40 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        )}

        {/* Rider KYC Table */}
        {tab === 'riders' && (
          <GlassCard className="overflow-hidden p-4 sm:p-6">
            <h2 className="text-base font-extrabold">
              Delivery Rider KYC Queue ({riders.length})
            </h2>
            <div className="mt-4 space-y-3">
              {riders.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">
                  No riders registered yet.
                </p>
              ) : (
                riders.map((rider) => (
                  <div
                    key={rider.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-black/8 bg-black/[0.02] p-4 sm:flex-row sm:items-center dark:border-white/10 dark:bg-white/[0.03]"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold">
                          {rider.user.name}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${kycBadgeClass(rider.kycStatus)}`}
                        >
                          {rider.kycStatus}
                        </span>
                        <span className="rounded-full bg-black/8 px-2 py-0.5 text-[10px] font-semibold dark:bg-white/10">
                          {rider.isOnline ? 'Online' : 'Offline'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Contact: {rider.user.phone ?? rider.user.email}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        Vehicle: {rider.vehicleType} •{' '}
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {rider.vehicleNumber}
                        </span>{' '}
                        • COD Cash: ₹{Math.round(rider.codCashInHandPaise / 100)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={
                          busyId === rider.id || rider.kycStatus === 'APPROVED'
                        }
                        onClick={() => void handleRiderKyc(rider.id, 'APPROVED')}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-500 disabled:opacity-40 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={
                          busyId === rider.id || rider.kycStatus === 'REJECTED'
                        }
                        onClick={() => void handleRiderKyc(rider.id, 'REJECTED')}
                        className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-red-500 disabled:opacity-40 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        )}

        {/* Users & COD Control */}
        {tab === 'users' && (
          <GlassCard className="overflow-x-auto p-4 sm:p-6">
            <h2 className="text-base font-extrabold">
              Registered Users ({users.length})
            </h2>
            <table className="mt-4 w-full text-left text-xs">
              <thead>
                <tr className="border-b border-black/10 text-[var(--text-secondary)] dark:border-white/10">
                  <th className="py-2 pr-4 font-semibold">Name</th>
                  <th className="py-2 pr-4 font-semibold">Role</th>
                  <th className="py-2 pr-4 font-semibold">Email / Phone</th>
                  <th className="py-2 pr-4 font-semibold">COD Status</th>
                  <th className="py-2 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/6 dark:divide-white/8">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 font-semibold">{u.name}</td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded-full bg-[var(--accent)]/12 px-2 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-[var(--text-secondary)]">
                      {u.phone ?? u.email}
                    </td>
                    <td className="py-2.5 pr-4">
                      {u.isCodBlocked ? (
                        <span className="font-semibold text-red-500">
                          COD Blocked
                        </span>
                      ) : (
                        <span className="text-emerald-500">Allowed</span>
                      )}
                    </td>
                    <td className="py-2.5 text-right">
                      {u.role === 'CUSTOMER' && (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() =>
                            void handleToggleCod(u.id, !u.isCodBlocked)
                          }
                          className="rounded-full border border-black/12 px-3 py-1 text-[11px] font-semibold transition hover:bg-black/5 dark:border-white/12 dark:hover:bg-white/10 cursor-pointer"
                        >
                          {u.isCodBlocked ? 'Unblock COD' : 'Block COD'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>
        )}

        {/* Recent Orders */}
        {tab === 'orders' && (
          <GlassCard className="overflow-x-auto p-4 sm:p-6">
            <h2 className="text-base font-extrabold">
              Recent Orders ({recentOrders.length})
            </h2>
            {recentOrders.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--text-secondary)]">
                No orders placed yet.
              </p>
            ) : (
              <table className="mt-4 w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-black/10 text-[var(--text-secondary)] dark:border-white/10">
                    <th className="py-2 pr-4 font-semibold">Order #</th>
                    <th className="py-2 pr-4 font-semibold">Restaurant</th>
                    <th className="py-2 pr-4 font-semibold">Customer</th>
                    <th className="py-2 pr-4 font-semibold">Total</th>
                    <th className="py-2 pr-4 font-semibold">Status</th>
                    <th className="py-2 font-semibold">Payment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/6 dark:divide-white/8">
                  {recentOrders.map((o) => (
                    <tr key={o.id}>
                      <td className="py-2.5 pr-4 font-mono font-bold">
                        {o.orderNumber}
                      </td>
                      <td className="py-2.5 pr-4">{o.restaurant.name}</td>
                      <td className="py-2.5 pr-4 text-[var(--text-secondary)]">
                        {o.customer.name}
                      </td>
                      <td className="py-2.5 pr-4 font-semibold">
                        ₹{Math.round(o.totalPaise / 100)}
                      </td>
                      <td className="py-2.5 pr-4">{o.orderStatus}</td>
                      <td className="py-2.5 text-[var(--text-secondary)]">
                        {o.paymentMethod} ({o.paymentStatus})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </GlassCard>
        )}
      </main>
    </div>
  );
}
