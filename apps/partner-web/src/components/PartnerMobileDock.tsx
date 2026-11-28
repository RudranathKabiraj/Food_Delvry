'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ClipboardList,
  Receipt,
  Settings,
  User,
  Utensils,
} from 'lucide-react';
import { usePartnerNav } from './PartnerNavContext';

const DOCK_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
  mass: 0.75,
};

export type PartnerDockTab = 'orders' | 'cashier' | 'menu' | 'payouts' | 'settings';

export function PartnerMobileDock() {
  const pathname = usePathname();
  const router = useRouter();
  const prefersReduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const { tab, setTab, incomingCount, readyCount } = usePartnerNav();

  const items = [
    { id: 'orders' as const, label: 'Orders', Icon: ClipboardList, badge: incomingCount },
    { id: 'cashier' as const, label: 'Cashier', Icon: Receipt, badge: readyCount },
    { id: 'menu' as const, label: 'Menu', Icon: Utensils },
    { id: 'settings' as const, label: 'Settings', Icon: Settings },
    { id: 'account' as const, label: 'Account', Icon: User },
  ];

  const isAccountRoute = pathname === '/account' || pathname === '/login';
  const routeIndex = Math.max(
    0,
    isAccountRoute ? 4 : items.findIndex((i) => i.id === tab),
  );
  const [optimisticIndex, setOptimisticIndex] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    setOptimisticIndex(null);
  }, [pathname, tab]);

  if (pathname === '/login') return null;

  const activeIndex = optimisticIndex ?? routeIndex;

  const indexFromClientX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return routeIndex;
    const ratio = Math.min(0.999, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.floor(ratio * items.length);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setOptimisticIndex(indexFromClientX(e.clientX));
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setOptimisticIndex(indexFromClientX(e.clientX));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    const nextIdx = indexFromClientX(e.clientX);
    setOptimisticIndex(nextIdx);
    const target = items[nextIdx];
    if (!target) return;

    if (target.id === 'account') {
      if (pathname !== '/account') router.push('/account');
    } else {
      setTab(target.id);
      if (pathname !== '/') {
        router.push('/');
      }
    }
  };

  return (
    <nav
      aria-label="Mobile partner navigation"
      className="fixed inset-x-3 bottom-3 z-40 sm:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div
        style={{
          backgroundColor: 'var(--dock-bg)',
          borderColor: 'var(--glass-border)',
        }}
        className="rounded-full border p-1 shadow-[0_12px_32px_rgba(0,0,0,0.14)] backdrop-blur-2xl"
      >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            setIsDragging(false);
            setOptimisticIndex(null);
          }}
          className="relative grid grid-cols-5 touch-none select-none items-center"
        >
          <motion.div
            aria-hidden="true"
            animate={{
              x: `${activeIndex * 100}%`,
              scaleX: isDragging ? 1.06 : 1,
              scaleY: isDragging ? 0.94 : 1,
            }}
            transition={prefersReduced ? { duration: 0 } : DOCK_SPRING}
            style={{
              willChange: 'transform',
              backgroundColor: 'var(--dock-pill)',
              borderColor: 'var(--dock-pill-border)',
            }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/5 rounded-full border shadow-[0_6px_18px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.2)]"
          />

          {items.map((item, idx) => {
            const Icon = item.Icon;
            const isHighlighted = idx === activeIndex;
            const badge = 'badge' in item ? item.badge : undefined;
            return (
              <div
                key={item.id}
                className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-[10px] font-semibold transition-colors ${
                  isHighlighted
                    ? 'text-[var(--accent)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <div className="relative">
                  <Icon className="h-4 w-4" />
                  {badge !== undefined && badge > 0 && (
                    <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[9px] font-bold text-white ring-2 ring-black/40">
                      {badge}
                    </span>
                  )}
                </div>
                <span>{item.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
