'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AuthPortalCard } from '@food-delvry/ui';

export default function RiderLoginPage() {
  const router = useRouter();

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Rider Portal
      </Link>

      <AuthPortalCard
        role="RIDER"
        title="GlassBite Rider"
        subtitle="Sign in or register as a delivery partner."
        onAuthenticated={(user, token) => {
          try {
            window.localStorage.setItem('glassbite_rider_user', JSON.stringify(user));
            window.localStorage.setItem('glassbite_rider_token', token);
          } catch {
            // Ignore storage restrictions
          }
          router.replace('/');
        }}
      />
    </main>
  );
}
