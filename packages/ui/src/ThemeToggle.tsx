'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Monitor, Moon, Sun } from 'lucide-react';
import { MobileBottomSheet } from './MobileBottomSheet';

export type ThemeMode = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'color-scheme';

const OPTIONS: { id: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'System', Icon: Monitor },
];

function applyScheme(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === 'system') {
    delete root.dataset.theme;
    root.style.colorScheme = 'light dark';
  } else {
    root.dataset.theme = mode;
    root.style.colorScheme = mode;
  }

  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = mode === 'system' ? 'light dark' : mode;
  }
}

export function ThemeToggle() {
  const [mode, setMode] = useState<ThemeMode>('system');
  const [open, setOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') {
        setMode(stored);
        applyScheme(stored);
      } else {
        setMode('system');
        applyScheme('system');
      }
    } catch {
      // Ignore storage restrictions
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY) return;
      const next: ThemeMode =
        e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'system';
      setMode(next);
      applyScheme(next);
    };

    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!open || isMobile) return;

    const updatePos = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMenuPos({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    };
    updatePos();

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        !containerRef.current?.contains(target) &&
        !menuRef.current?.contains(target)
      ) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, isMobile]);

  const selectMode = (next: ThemeMode) => {
    setMode(next);
    applyScheme(next);
    setOpen(false);
    try {
      if (next === 'system') {
        window.localStorage.removeItem(STORAGE_KEY);
      } else {
        window.localStorage.setItem(STORAGE_KEY, next);
      }
    } catch {
      // Ignore storage restrictions
    }
  };

  const ActiveIcon = OPTIONS.find((o) => o.id === mode)?.Icon ?? Monitor;

  const optionsList = OPTIONS.map(({ id, label, Icon }) => {
    const active = mode === id;
    return (
      <button
        key={id}
        type="button"
        role="menuitemradio"
        aria-checked={active}
        onClick={() => selectMode(id)}
        className={`flex w-full items-center justify-between rounded-2xl sm:rounded-xl px-4 py-3 sm:px-3 sm:py-2 text-sm sm:text-xs font-semibold cursor-pointer transition ${
          active
            ? 'bg-[var(--accent)] text-white'
            : 'text-[var(--text-primary)] hover:bg-black/5 dark:hover:bg-white/10'
        }`}
      >
        <span className="inline-flex items-center gap-3 sm:gap-2">
          <Icon className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
          {label}
        </span>
        {active && <Check className="h-4 w-4 sm:h-3.5 sm:w-3.5" />}
      </button>
    );
  });

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Theme preference"
        className="liquid-glass inline-flex items-center gap-1 rounded-full px-2.5 py-2 text-xs font-semibold cursor-pointer hover:opacity-90"
      >
        <ActiveIcon className="h-4 w-4 text-[var(--accent)]" />
        <ChevronDown className="h-3 w-3 text-[var(--text-secondary)]" />
      </button>

      {isMobile ? (
        <MobileBottomSheet
          open={open}
          onClose={() => setOpen(false)}
          title="Appearance"
        >
          <div role="menu" aria-label="Select theme" className="space-y-1.5">
            {optionsList}
          </div>
        </MobileBottomSheet>
      ) : (
        open &&
        menuPos &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Select theme"
            style={{ top: menuPos.top, right: menuPos.right }}
            className="fixed z-[9999] w-36 rounded-2xl border border-black/10 bg-white/95 p-1.5 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-[#1c1c1e]/95"
          >
            {optionsList}
          </div>,
          document.body,
        )
      )}
    </div>
  );
}
