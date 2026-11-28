import { CustomerHeader } from '@/components/glass/CustomerHeader';
import { AccountHub } from '@/features/account/AccountHub';

export default function LoginPage() {
  return (
    <div className="min-h-dvh pb-28">
      <CustomerHeader />
      <main className="mx-auto max-w-4xl px-4 pt-8 sm:px-6">
        <AccountHub />
      </main>
    </div>
  );
}
