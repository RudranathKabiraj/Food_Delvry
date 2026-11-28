'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { APPLE_SPRING } from './GlassCard';

export interface NavPillItem {
  id: string;
  label: string;
}

interface GlassNavPillProps {
  items: NavPillItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function GlassNavPill({ items, activeId, onSelect }: GlassNavPillProps) {
  const prefersReduced = useReducedMotion();

  return (
    <nav
      aria-label="Workspace switcher"
      className="liquid-glass inline-flex items-center gap-1 rounded-full p-1.5"
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            className="relative rounded-full px-4 py-2 text-sm font-medium cursor-pointer transition-colors"
            style={{
              color: isActive ? '#ffffff' : 'var(--text-primary)',
            }}
          >
            {isActive && (
              <motion.span
                layoutId="glass-nav-pill-active"
                transition={prefersReduced ? { duration: 0 } : APPLE_SPRING}
                className="absolute inset-0 rounded-full bg-[var(--accent)] shadow-md"
              />
            )}
            <span className="relative z-10">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
