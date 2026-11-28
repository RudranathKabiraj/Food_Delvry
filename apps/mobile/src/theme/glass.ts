export const GLASS_SPRING = {
  damping: 22,
  stiffness: 320,
  mass: 0.9,
} as const;

export const GLASS_TOKENS = {
  light: {
    canvas: '#F4F5F8',
    glassBg: 'rgba(255, 255, 255, 0.65)',
    glassBorder: 'rgba(255, 255, 255, 0.85)',
    textPrimary: '#0F172A',
    textSecondary: '#475569',
    accent: '#007AFF',
  },
  dark: {
    canvas: '#0A0B0F',
    glassBg: 'rgba(28, 28, 34, 0.62)',
    glassBorder: 'rgba(255, 255, 255, 0.16)',
    textPrimary: '#F8FAFC',
    textSecondary: '#94A3B8',
    accent: '#0A84FF',
  },
} as const;
