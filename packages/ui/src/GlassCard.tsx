'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

export const APPLE_SPRING = {
  type: 'spring' as const,
  stiffness: 350,
  damping: 28,
  mass: 1,
};

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}

export function GlassCard({
  children,
  className = '',
  interactive = false,
}: GlassCardProps) {
  const prefersReduced = useReducedMotion();
  const canHover =
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover)').matches;

  return (
    <motion.div
      whileHover={
        interactive && canHover && !prefersReduced
          ? { y: -2, scale: 1.008 }
          : undefined
      }
      whileTap={interactive && !prefersReduced ? { scale: 0.985 } : undefined}
      transition={APPLE_SPRING}
      className={`liquid-glass rounded-3xl p-5 ${className}`}
    >
      {children}
    </motion.div>
  );
}
