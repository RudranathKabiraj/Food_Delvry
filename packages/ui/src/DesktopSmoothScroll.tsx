'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

/**
 * Enables Lenis smooth scrolling on desktop (fine pointer, >= 768px)
 * while preserving native touch scrolling on mobile devices.
 */
export function DesktopSmoothScroll() {
  useEffect(() => {
    const isDesktop = window.matchMedia(
      '(pointer: fine) and (min-width: 768px)',
    ).matches;
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    if (!isDesktop || prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return null;
}
