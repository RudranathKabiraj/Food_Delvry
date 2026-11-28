'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Sparkles, LogIn } from 'lucide-react';
import { GlassNavPill } from './GlassNavPill';

const WORKSPACES = [
  { id: '/', label: 'Customer' },
  { id: '/partner', label: 'Shopkeeper' },
  { id: '/rider', label: 'Rider' },
];

export function WorkspaceHeader() {
  const pathname = usePathname();
  const router = useRouter();

  const activeId = pathname.startsWith('/partner')
    ? '/partner'
    : pathname.startsWith('/rider')
      ? '/rider'
      : '/';

  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Link href="/" className="flex items-center gap-3">
        <div className="liquid-glass flex h-11 w-11 items-center justify-center rounded-2xl">
          <Sparkles className="h-5 w-5 text-[var(--accent)]" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight">GlassBite</h1>
          <p className="text-xs text-[var(--text-secondary)]">
            Liquid Glass Food Delivery
          </p>
        </div>
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <GlassNavPill
          items={WORKSPACES}
          activeId={activeId}
          onSelect={(path) => router.push(path)}
        />
        <Link
          href="/login"
          className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold hover:opacity-90"
        >
          <LogIn className="h-4 w-4 text-[var(--accent)]" />
          Sign In
        </Link>
      </div>
    </header>
  );
}
