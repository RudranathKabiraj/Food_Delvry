'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/features/auth/AuthContext';
import { CartProvider } from '@/features/customer/CartContext';
import { LocationProvider } from '@/features/customer/LocationContext';
import { DesktopSmoothScroll } from '@/components/glass/DesktopSmoothScroll';
import { MobileBottomNav } from '@/components/glass/MobileBottomNav';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <LocationProvider>
        <CartProvider>
          <DesktopSmoothScroll />
          {children}
          <MobileBottomNav />
        </CartProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
