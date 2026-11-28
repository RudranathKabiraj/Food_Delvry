import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PartnerNavProvider } from '@/components/PartnerNavContext';

export const metadata: Metadata = {
  title: 'GlassBite Partner — Restaurant Dashboard',
  description: 'Shopkeeper command center for live orders, menu, and payouts.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  colorScheme: 'light dark',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <PartnerNavProvider>{children}</PartnerNavProvider>
      </body>
    </html>
  );
}
