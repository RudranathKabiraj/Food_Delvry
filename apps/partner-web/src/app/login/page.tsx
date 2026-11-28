'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AuthPortalCard } from '@food-delvry/ui';

export default function PartnerLoginPage() {
  const router = useRouter();

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col justify-center gap-6 px-4 py-10 sm:px-6">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <AuthPortalCard
        role="SHOPKEEPER"
        title="GlassBite Partner"
        subtitle="Sign in or register your restaurant."
        onAuthenticated={(user, token) => {
          try {
            window.localStorage.setItem('glassbite_partner_user', JSON.stringify(user));
            window.localStorage.setItem('glassbite_partner_token', token);
          } catch {
            // Ignore storage restrictions
          }
          router.replace('/');
        }}
      />
    </main>
  );
}
