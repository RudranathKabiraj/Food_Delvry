'use client';

import { motion, useReducedMotion, type HTMLMotionProps } from 'framer-motion';
import { APPLE_SPRING } from './GlassCard';

interface SpringButtonProps extends HTMLMotionProps<'button'> {
  variant?: 'primary' | 'glass';
}

export function SpringButton({
  variant = 'primary',
  className = '',
  children,
  ...props
}: SpringButtonProps) {
  const prefersReduced = useReducedMotion();

  const variantClasses =
    variant === 'primary'
      ? 'bg-[var(--accent)] text-white shadow-lg shadow-orange-500/25'
      : 'liquid-glass text-[var(--text-primary)]';

  return (
    <motion.button
      whileHover={prefersReduced ? undefined : { scale: 1.02 }}
      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
      transition={APPLE_SPRING}
      className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold cursor-pointer select-none ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
}
