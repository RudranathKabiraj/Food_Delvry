'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useVelocity,
  useTransform,
} from 'framer-motion';
import { Home, Search, ShoppingBag, User } from 'lucide-react';
import { useCart } from '@/features/customer/CartContext';
import { LiquidGlass, PopOutLiquidPill } from '@food-delvry/ui';

// iOS 26 Fluid Jelly Spring Physics
const APPLE_DOCK_SPRING = {
  stiffness: 420,
  damping: 28,
  mass: 0.55,
};

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount } = useCart();
  const prefersReduced = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);

  const items = [
    { href: '/', label: 'Home', Icon: Home, active: pathname === '/' },
    { href: '/search', label: 'Search', Icon: Search, active: pathname === '/search' },
    {
      href: '/checkout',
      label: 'Cart',
      Icon: ShoppingBag,
      active: pathname === '/checkout',
      badge: itemCount,
    },
    {
      href: '/account',
      label: 'Account',
      Icon: User,
      active: pathname === '/account' || pathname === '/login',
    },
  ];

  const routeIndex = Math.max(0, items.findIndex((i) => i.active));
  const [highlightedIdx, setHighlightedIdx] = useState<number>(routeIndex);
  const [isPressing, setIsPressing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [slotWidth, setSlotWidth] = useState(88);

  const lastPointerX = useRef(0);
  const lastPointerTime = useRef(0);
  const pointerVelocity = useRef(0);
  const startIdx = useRef(routeIndex);

  const rawX = useMotionValue(0);
  const springX = useSpring(rawX, prefersReduced ? { duration: 0 } : APPLE_DOCK_SPRING);

  // Velocity-driven physical fluid deformation (viscous liquid stretching)
  const xVelocity = useVelocity(springX);
  const stretchX = useTransform(xVelocity, [-2000, -800, 0, 800, 2000], [1.32, 1.16, 1, 1.16, 1.32]);
  const stretchY = useTransform(xVelocity, [-2000, -800, 0, 800, 2000], [0.78, 0.88, 1, 0.88, 0.78]);

  const syncPillToIndex = (idx: number, instant = false) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const slot = rect.width / items.length;
    setSlotWidth(slot);
    const targetPx = idx * slot;
    if (instant) {
      rawX.jump(targetPx);
      springX.jump(targetPx);
    } else {
      rawX.set(targetPx);
    }
  };

  useEffect(() => {
    setHighlightedIdx(routeIndex);
    syncPillToIndex(routeIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeIndex, pathname]);

  useEffect(() => {
    const onResize = () => syncPillToIndex(highlightedIdx, true);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightedIdx]);

  const indexFromClientX = (clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return routeIndex;
    const ratio = Math.min(0.999, Math.max(0, (clientX - rect.left) / rect.width));
    return Math.floor(ratio * items.length);
  };

  const updateDragPosition = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    const slotW = rect.width / items.length;
    const clampedX = Math.min(
      rect.width - slotW,
      Math.max(0, clientX - rect.left - slotW / 2),
    );
    rawX.set(clampedX);
    const idx = indexFromClientX(clientX);
    if (idx !== highlightedIdx) setHighlightedIdx(idx);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsPressing(true);
    setIsDragging(true);
    lastPointerX.current = e.clientX;
    lastPointerTime.current = performance.now();
    pointerVelocity.current = 0;
    startIdx.current = highlightedIdx;
    updateDragPosition(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const now = performance.now();
    const dt = Math.max(1, now - lastPointerTime.current);
    const dx = e.clientX - lastPointerX.current;
    // Exponential smoothing for natural physical gesture momentum
    const instantV = (dx / dt) * 1000;
    pointerVelocity.current = pointerVelocity.current * 0.35 + instantV * 0.65;
    lastPointerX.current = e.clientX;
    lastPointerTime.current = now;
    updateDragPosition(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsPressing(false);
    if (!isDragging) return;
    setIsDragging(false);

    const v = pointerVelocity.current;
    let nextIdx = indexFromClientX(e.clientX);

    // Dynamic Inertia & Flick threshold:
    // If user fast-swipes with momentum (>360px/s), fling to next/prev tab with spring bounce
    if (v > 360 && startIdx.current === nextIdx) {
      nextIdx = Math.min(items.length - 1, startIdx.current + 1);
    } else if (v < -360 && startIdx.current === nextIdx) {
      nextIdx = Math.max(0, startIdx.current - 1);
    }

    setHighlightedIdx(nextIdx);
    syncPillToIndex(nextIdx);

    const target = items[nextIdx];
    if (target && target.href !== pathname) {
      router.push(target.href);
    }
  };

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 sm:hidden overflow-visible"
    >
      <div className="relative h-[60px] w-full overflow-visible">
        {/* ================================================================== */}
        {/* 1. OUTER GLASS BAR (Background Layer - Refracts underlying page)   */}
        {/* ================================================================== */}
        <LiquidGlass
          radius={30}
          refraction={18}
          bezel={16}
          fringe={0.08}
          specularIntensity={0.45}
          className="pointer-events-none w-full h-full"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--ios-dock-bg)',
            border: '1px solid var(--ios-dock-border)',
            boxShadow: 'var(--ios-dock-shadow)',
          }}
        />

        {/* ================================================================== */}
        {/* 2. TAB ICONS AND LABELS (Middle Interactive Layer)                */}
        {/* ================================================================== */}
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            setIsPressing(false);
            setIsDragging(false);
            setHighlightedIdx(routeIndex);
            syncPillToIndex(routeIndex);
          }}
          className="absolute inset-0 z-10 grid h-full grid-cols-4 touch-none select-none items-center"
        >
          {items.map(({ href, label, Icon, badge }, idx) => {
            const isHighlighted = idx === highlightedIdx;
            return (
              <motion.div
                key={href}
                animate={{
                  scale: isHighlighted && isPressing ? 1.08 : 1,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 440,
                  damping: 28,
                }}
                className={`flex h-full flex-col items-center justify-center gap-0.5 rounded-full py-1 text-[11px] transition-colors duration-150 origin-center ${
                  isHighlighted
                    ? 'text-[var(--ios-tab-active)] font-semibold'
                    : 'text-[var(--ios-tab-text)] font-medium hover:opacity-90'
                }`}
              >
                <div className="relative flex h-5 w-5 items-center justify-center">
                  <Icon
                    className={`h-[18px] w-[18px] transition-[color,stroke-width,filter] duration-200 ${
                      isHighlighted
                        ? 'stroke-[2.4] text-[var(--ios-tab-active)] drop-shadow-[0_0_8px_rgba(0,122,255,0.4)]'
                        : 'stroke-[1.8] text-[var(--ios-tab-text)]'
                    }`}
                  />
                  {badge !== undefined && badge > 0 && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ios-tab-active)] px-1 text-[9px] font-bold text-white shadow-sm ring-2 ring-black/30">
                      {badge}
                    </span>
                  )}
                </div>
                <span className="flex h-3.5 items-center justify-center text-[10.5px] leading-none tracking-tight">
                  {label}
                </span>
              </motion.div>
            );
          })}
        </div>

        {/* ================================================================== */}
        {/* 3. INNER GLASS PILL (Top Layer - Refracts outer bar & tab icons)   */}
        {/* ================================================================== */}
        <motion.div
          aria-hidden="true"
          style={{
            x: springX,
            willChange: 'transform',
          }}
          className="pointer-events-none absolute left-0 top-0 z-30 overflow-visible"
        >
          <PopOutLiquidPill
            isGrown={isPressing || isDragging}
            restWidth={Math.max(40, Math.round(slotWidth - 8))}
            restHeight={54}
            grownWidthRatio={1.25}
            grownHeightRatio={1.5}
            restRadius={26}
            grownRadius={40}
            slotWidth={slotWidth}
            barHeight={60}
          />
        </motion.div>
      </div>
    </nav>
  );
}
