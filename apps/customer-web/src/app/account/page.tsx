import { CustomerHeader } from '@/components/glass/CustomerHeader';
import { AccountHub } from '@/features/account/AccountHub';

export default function AccountPage() {
  return (
    <div className="min-h-dvh pb-28">
      <CustomerHeader />
      <main className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <AccountHub />
      </main>
    </div>
  );
}
