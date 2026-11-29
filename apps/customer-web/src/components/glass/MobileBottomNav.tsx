'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Search, ShoppingBag, User } from 'lucide-react';
import { useCart } from '@/features/customer/CartContext';
import { LiquidGlass, buildMaps } from '@food-delvry/ui';

const GROW = 3; // px the pill sticks out above and below while dragging

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount } = useCart();
  const rawId = useId();
  const uid = 'lg_dock_' + rawId.replace(/[^a-zA-Z0-9]/g, '');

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

  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const downRef = useRef({ offset: 0, startX: 0, moved: false, startTime: 0 });
  const velocityRef = useRef(0); // px / second
  const lastMoveRef = useRef({ x: 0, time: 0 });
  const currentCxRef = useRef(0);
  const springRafRef = useRef<number>(0);

  const [barW, setBarW] = useState(360);
  const [active, setActive] = useState(routeIndex);
  const [dragging, setDragging] = useState(false);
  const [cx, setCx] = useState(0);

  // Sync active index when route changes
  useEffect(() => {
    setActive(routeIndex);
  }, [routeIndex, pathname]);

  // Track bar width via ResizeObserver
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const update = () => {
      const w = el.offsetWidth;
      if (w > 0) setBarW(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // All sizes derived from bar width
  const BAR_H = Math.round(Math.max(56, Math.min(68, barW * 0.18)));
  const INSET = 8; // equal gap on all 4 sides
  const slotW = (barW - INSET * 2) / items.length;

  const restW = slotW; // full slot width
  const restH = BAR_H - INSET * 2; // clearly smaller than bar
  const dragH = BAR_H + GROW * 2; // only slightly taller (sticks out above/below)
  const dragW = Math.max(slotW * 1.25, dragH * 1.9); // wider, never a circle

  const width = dragging ? dragW : restW;
  const height = dragging ? dragH : restH;
  const top = dragging ? -GROW : INSET;

  const restCxOf = useCallback(
    (idx: number) => INSET + idx * slotW + slotW / 2,
    [INSET, slotW],
  );

  const minC = INSET + slotW / 2;
  const maxC = barW - INSET - slotW / 2;
  const clamp = useCallback((v: number) => Math.max(minC, Math.min(maxC, v)), [minC, maxC]);
  const slotOf = useCallback(
    (x: number) => Math.max(0, Math.min(items.length - 1, Math.floor((x - INSET) / slotW))),
    [INSET, slotW, items.length],
  );

  // Initialize and track rest center position
  useEffect(() => {
    const targetCx = restCxOf(active);
    if (!dragging) {
      currentCxRef.current = targetCx;
      setCx(targetCx);
      if (pillRef.current) {
        pillRef.current.style.transform = `translate3d(${targetCx - restW / 2}px, 0, 0) scale(1, 1)`;
      }
    }
  }, [active, restCxOf, dragging, restW]);

  // Pre-build dual displacement maps & specular rims (zero canvas generation during drag)
  const [maps, setMaps] = useState<{
    rest: { map: string; spec: string };
    drag: { map: string; spec: string };
  } | null>(null);

  useEffect(() => {
    if (restW <= 0 || restH <= 0 || dragW <= 0 || dragH <= 0) return;
    const rMaps = buildMaps(Math.round(restW), restH, restH / 2, 5, 0.95);
    const dMaps = buildMaps(Math.round(dragW), dragH, dragH / 2, 8, 1.45);
    setMaps({ rest: rMaps, drag: dMaps });
  }, [restW, restH, dragW, dragH]);

  // =========================================================================
  // COMPLETE 2ND-ORDER ANALYTIC SPRING PHYSICS SIMULATION (Apple Fluid Spring)
  // =========================================================================
  const runSpringAnimation = useCallback(
    (x0: number, xTarget: number, v0: number) => {
      cancelAnimationFrame(springRafRef.current);

      // Calibrated Apple Spring constants
      // Higher stiffness + moderate damping gives energetic, velocity-dependent snap
      const k = 460; // stiffness
      const m = 0.52; // mass
      const c = 26; // damping
      const omega0 = Math.sqrt(k / m); // ~29.74 rad/s
      const zeta = c / (2 * Math.sqrt(k * m)); // ~0.84 (underdamped spring with snappy overshoot)
      const omegaD = omega0 * Math.sqrt(Math.max(0.01, 1 - zeta * zeta)); // ~16.14 rad/s

      // Clamp initial velocity to realistic physical boundaries
      const boundedV0 = Math.max(-3600, Math.min(3600, v0));
      const startTime = performance.now();

      const step = () => {
        const now = performance.now();
        const t = (now - startTime) / 1000; // time in seconds

        const decay = Math.exp(-zeta * omega0 * t);
        const cosVal = Math.cos(omegaD * t);
        const sinVal = Math.sin(omegaD * t);
        const xOffset = x0 - xTarget;
        const B = (boundedV0 + zeta * omega0 * xOffset) / omegaD;

        // Position & instantaneous velocity at time t
        const currentX = xTarget + decay * (xOffset * cosVal + B * sinVal);
        const currentV =
          decay *
          (-zeta * omega0 * (xOffset * cosVal + B * sinVal) +
            (-xOffset * omegaD * sinVal + B * omegaD * cosVal));

        currentCxRef.current = currentX;

        // Fluid liquid deformation: horizontal stretch and vertical squash based on speed
        const speed = Math.abs(currentV);
        const stretchX = 1 + Math.min(0.28, speed / 2800);
        const stretchY = 1 - Math.min(0.16, speed / 3600);

        if (pillRef.current) {
          pillRef.current.style.transform = `translate3d(${currentX - restW / 2}px, 0, 0) scale(${stretchX}, ${stretchY})`;
        }

        // Settling threshold
        if (t > 0.08 && Math.abs(currentX - xTarget) < 0.25 && speed < 5) {
          currentCxRef.current = xTarget;
          setCx(xTarget);
          if (pillRef.current) {
            pillRef.current.style.transform = `translate3d(${xTarget - restW / 2}px, 0, 0) scale(1, 1)`;
          }
          return;
        }

        springRafRef.current = requestAnimationFrame(step);
      };

      springRafRef.current = requestAnimationFrame(step);
    },
    [restW],
  );

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!barRef.current) return;
    cancelAnimationFrame(springRafRef.current);

    const rect = barRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const currentPillCx = currentCxRef.current || restCxOf(active);
    const onPill = Math.abs(x - currentPillCx) <= restW / 2;

    downRef.current = {
      offset: onPill ? x - currentPillCx : 0,
      startX: x,
      moved: false,
      startTime: performance.now(),
    };
    velocityRef.current = 0;
    lastMoveRef.current = { x: e.clientX, time: performance.now() };

    barRef.current.setPointerCapture(e.pointerId);
    const initialCx = clamp(x - downRef.current.offset);
    currentCxRef.current = initialCx;
    setCx(initialCx);
    setDragging(true);

    if (pillRef.current) {
      pillRef.current.style.transform = `translate3d(${initialCx - dragW / 2}px, 0, 0) scale(1, 1)`;
    }
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !barRef.current) return;
    const now = performance.now();
    const dt = (now - lastMoveRef.current.time) / 1000;

    if (dt > 0.003) {
      const instV = (e.clientX - lastMoveRef.current.x) / dt;
      // Exponential moving filter to smooth pointer noise while keeping high responsiveness
      velocityRef.current = velocityRef.current * 0.35 + instV * 0.65;
      lastMoveRef.current = { x: e.clientX, time: now };
    }

    const rect = barRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (Math.abs(x - downRef.current.startX) > 4) {
      downRef.current.moved = true;
    }

    const newCx = clamp(x - downRef.current.offset);
    currentCxRef.current = newCx;
    setCx(newCx);

    // Dynamic fluid stretch while dragging based on hand velocity
    const speed = Math.abs(velocityRef.current);
    const stretchX = 1 + Math.min(0.24, speed / 3200);
    const stretchY = 1 - Math.min(0.14, speed / 4000);

    if (pillRef.current) {
      pillRef.current.style.transform = `translate3d(${newCx - dragW / 2}px, 0, 0) scale(${stretchX}, ${stretchY})`;
    }
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !barRef.current) return;
    try {
      barRef.current.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if pointer capture already lost
    }

    // Decay velocity if the finger lingered or stopped moving before lifting
    const timeSinceMove = performance.now() - lastMoveRef.current.time;
    if (timeSinceMove > 50) {
      velocityRef.current *= Math.max(0, 1 - (timeSinceMove - 50) / 100);
    }

    const v0 = velocityRef.current;
    const rect = barRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;

    // Projected target: momentum projection for fast flick gestures
    const projectedX = currentCxRef.current + v0 * 0.13;
    const nextIdx = slotOf(downRef.current.moved ? projectedX : x);

    setActive(nextIdx);
    setDragging(false);

    // Launch complete analytic spring physics to target tab
    const targetCx = restCxOf(nextIdx);
    runSpringAnimation(currentCxRef.current, targetCx, downRef.current.moved ? v0 : 0);

    const target = items[nextIdx];
    if (target && target.href !== pathname) {
      router.push(target.href);
    }
  };

  const liveTab = dragging ? slotOf(cx) : active; // tab under the pill right now

  const restS0 = 8 * 2;
  const dragS0 = 16 * 2;
  const fringe = 0.08;

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-40 sm:hidden overflow-visible pointer-events-auto"
    >
      {/* SVG REFRACTION FILTERS FOR REST AND DRAG PILL SIZES */}
      {maps && maps.rest.map && maps.drag.map && (
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
          <filter
            id={`${uid}_rest`}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={Math.round(restW)}
            height={restH}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={maps.rest.map}
              x="0"
              y="0"
              width={Math.round(restW)}
              height={restH}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={restS0 * (1 + fringe)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dr"
            />
            <feColorMatrix
              in="dr"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="r"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={restS0}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dg"
            />
            <feColorMatrix
              in="dg"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="g"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={restS0 * (1 - fringe)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="db"
            />
            <feColorMatrix
              in="db"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="b"
            />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>

          <filter
            id={`${uid}_drag`}
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width={Math.round(dragW)}
            height={dragH}
            colorInterpolationFilters="sRGB"
          >
            <feImage
              href={maps.drag.map}
              x="0"
              y="0"
              width={Math.round(dragW)}
              height={dragH}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={dragS0 * (1 + fringe * 1.2)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dr"
            />
            <feColorMatrix
              in="dr"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="r"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={dragS0}
              xChannelSelector="R"
              yChannelSelector="G"
              result="dg"
            />
            <feColorMatrix
              in="dg"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="g"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="map"
              scale={dragS0 * (1 - fringe * 1.2)}
              xChannelSelector="R"
              yChannelSelector="G"
              result="db"
            />
            <feColorMatrix
              in="db"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="b"
            />
            <feBlend in="r" in2="g" mode="screen" result="rg" />
            <feBlend in="rg" in2="b" mode="screen" />
          </filter>
        </svg>
      )}

      {/* DOCK BAR CHAMBER (Reference layout & physics) */}
      <div
        ref={barRef}
        className="glass-bar"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        style={{
          position: 'relative',
          width: 'calc(100vw - 24px)',
          maxWidth: 420,
          margin: '0 auto',
          height: BAR_H,
          borderRadius: BAR_H / 2,
          overflow: 'visible', // pill may stick out of the bar
          touchAction: 'none',
          padding: `0 ${INSET}px`,
          boxSizing: 'border-box',
          display: 'grid',
          gridTemplateColumns: `repeat(${items.length}, 1fr)`,
        }}
      >
        {/* 1. OUTER GLASS BAR (Refracts underlying page content) */}
        <LiquidGlass
          radius={BAR_H / 2}
          refraction={22}
          bezel={18}
          fringe={0.09}
          specularIntensity={0.55}
          className="pointer-events-none w-full h-full"
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: BAR_H / 2,
            background: 'var(--ios-dock-bg)',
            border: '1px solid var(--ios-dock-border)',
            boxShadow: 'var(--ios-dock-shadow)',
          }}
        />

        {/* 2. TAB ICONS AND LABELS */}
        {items.map((item, i) => (
          <div
            key={item.href}
            style={{
              position: 'relative',
              zIndex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 2,
              color: i === liveTab ? 'var(--ios-tab-active)' : 'var(--ios-tab-text)',
              transition: 'color 150ms ease',
              userSelect: 'none',
            }}
          >
            <div className="relative flex h-5 w-5 items-center justify-center">
              <item.Icon
                className={`h-[18px] w-[18px] transition-[color,stroke-width,filter] duration-200 ${
                  i === liveTab
                    ? 'stroke-[2.4] text-[var(--ios-tab-active)] drop-shadow-[0_0_8px_rgba(0,122,255,0.4)]'
                    : 'stroke-[1.8] text-[var(--ios-tab-text)]'
                }`}
              />
              {item.badge !== undefined && item.badge > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ios-tab-active)] px-1 text-[9px] font-bold text-white shadow-sm ring-2 ring-black/30">
                  {item.badge}
                </span>
              )}
            </div>
            <span className="flex h-3.5 items-center justify-center text-[10.5px] leading-none tracking-tight">
              {item.label}
            </span>
          </div>
        ))}

        {/* 3. INNER GLASS PILL (Top Layer - Clear Glass Lens with Complete Spring Physics) */}
        <div
          ref={pillRef}
          className="glass-pill"
          style={{
            position: 'absolute',
            zIndex: 2,
            left: 0,
            top,
            width,
            height,
            borderRadius: height / 2, // always height / 2, so no circle
            transform: `translate3d(${(currentCxRef.current || restCxOf(active)) - width / 2}px, 0, 0) scale(1, 1)`,
            transformOrigin: 'center center',
            willChange: 'transform',
            transition:
              'width .28s cubic-bezier(.34,1.56,.64,1), height .28s cubic-bezier(.34,1.56,.64,1), top .28s cubic-bezier(.34,1.56,.64,1), border-radius .28s, box-shadow .3s, background .3s, border-color .3s',
            background: dragging ? 'var(--ios-pill-bg-grown)' : 'var(--ios-pill-bg)',
            border: '0.5px solid var(--ios-pill-border)',
            outline: 'none',
            boxShadow: dragging ? 'var(--ios-pill-shadow-drag)' : 'var(--ios-pill-shadow)',
            WebkitBackdropFilter: 'saturate(1.45)',
            backdropFilter: maps
              ? dragging
                ? `url(#${uid}_drag) saturate(1.45)`
                : `url(#${uid}_rest) saturate(1.35)`
              : 'saturate(1.35)',
            pointerEvents: 'none',
          }}
        >
          {maps && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                borderRadius: height / 2,
                pointerEvents: 'none',
                backgroundImage: dragging ? `url(${maps.drag.spec})` : `url(${maps.rest.spec})`,
                backgroundSize: '100% 100%',
                transition: 'background-image 150ms ease, border-radius .28s',
              }}
            />
          )}
        </div>
      </div>
    </nav>
  );
}
