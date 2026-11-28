'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Home, Search, ShoppingBag, User } from 'lucide-react';
import { useCart } from '@/features/customer/CartContext';
import { LiquidGlass, buildMaps } from '@food-delvry/ui';

const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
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
  const downRef = useRef({ offset: 0, startX: 0, moved: false });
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

  const restCx = INSET + active * slotW + slotW / 2;
  const centerX = dragging ? cx : restCx;

  const minC = INSET + slotW / 2;
  const maxC = barW - INSET - slotW / 2;
  const clamp = (v: number) => Math.max(minC, Math.min(maxC, v));
  const slotOf = (x: number) =>
    Math.max(0, Math.min(items.length - 1, Math.floor((x - INSET) / slotW)));

  // Pre-build dual displacement maps & specular rims (zero canvas generation during drag)
  const [maps, setMaps] = useState<{
    rest: { map: string; spec: string };
    drag: { map: string; spec: string };
  } | null>(null);

  useEffect(() => {
    if (restW <= 0 || restH <= 0 || dragW <= 0 || dragH <= 0) return;
    const rMaps = buildMaps(Math.round(restW), restH, restH / 2, 5, 0.9);
    const dMaps = buildMaps(Math.round(dragW), dragH, dragH / 2, 8, 1.4);
    setMaps({ rest: rMaps, drag: dMaps });
  }, [restW, restH, dragW, dragH]);

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!barRef.current) return;
    const rect = barRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const onPill = Math.abs(x - restCx) <= restW / 2;
    downRef.current = { offset: onPill ? x - restCx : 0, startX: x, moved: false };
    barRef.current.setPointerCapture(e.pointerId);
    setCx(clamp(x - downRef.current.offset));
    setDragging(true);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !barRef.current) return;
    const rect = barRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (Math.abs(x - downRef.current.startX) > 4) downRef.current.moved = true;
    setCx(clamp(x - downRef.current.offset));
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !barRef.current) return;
    try {
      barRef.current.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if pointer capture already lost
    }
    const rect = barRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const nextIdx = slotOf(downRef.current.moved ? cx : x);
    setActive(nextIdx);
    setDragging(false);

    const target = items[nextIdx];
    if (target && target.href !== pathname) {
      router.push(target.href);
    }
  };

  const liveTab = dragging ? slotOf(cx) : active; // tab under the pill right now

  const restS0 = 8 * 2;
  const dragS0 = 16 * 2;
  const fringe = 0.06;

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
          refraction={18}
          bezel={16}
          fringe={0.08}
          specularIntensity={0.45}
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

        {/* 3. INNER GLASS PILL (Top Layer - Clear Glass Lens) */}
        <div
          className="glass-pill"
          style={{
            position: 'absolute',
            zIndex: 2,
            left: 0,
            top,
            width,
            height,
            borderRadius: height / 2, // always height / 2, so no circle
            transform: `translateX(${centerX - width / 2}px)`,
            transition: dragging
              ? `transform .06s linear, width .3s ${SPRING}, height .3s ${SPRING}, top .3s ${SPRING}, border-radius .3s, box-shadow .3s`
              : `transform .35s ${SPRING}, width .3s ${SPRING}, height .3s ${SPRING}, top .3s ${SPRING}, border-radius .3s, box-shadow .3s`,
            background: 'rgba(255, 255, 255, 0.03)',
            border: 'none',
            outline: 'none',
            boxShadow: dragging ? '0 16px 36px rgba(0, 0, 0, 0.55)' : 'none',
            WebkitBackdropFilter: 'saturate(1.4)',
            backdropFilter: maps
              ? dragging
                ? `url(#${uid}_drag) saturate(1.4)`
                : `url(#${uid}_rest) saturate(1.3)`
              : 'saturate(1.3)',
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
                transition: 'background-image 150ms ease, border-radius .3s',
              }}
            />
          )}
        </div>
      </div>
    </nav>
  );
}
