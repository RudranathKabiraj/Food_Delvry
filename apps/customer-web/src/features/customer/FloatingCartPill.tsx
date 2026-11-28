'use client';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Trash2 } from 'lucide-react';
import { APPLE_SPRING } from '@/components/glass/GlassCard';
import { useCart } from './CartContext';

export function FloatingCartPill() {
  const { itemCount, restaurantName, quote, clearCart } = useCart();

  return (
    <AnimatePresence>
      {itemCount > 0 && quote && (
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 40, opacity: 0 }}
          transition={APPLE_SPRING}
          className="fixed bottom-5 left-1/2 z-40 hidden w-[min(92vw,32rem)] -translate-x-1/2 sm:block"
        >
          <div className="liquid-glass flex items-center justify-between gap-4 rounded-full px-5 py-2.5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs text-[var(--text-secondary)]">
                  {restaurantName}
                </p>
                <p className="whitespace-nowrap text-sm font-bold">
                  {itemCount} {itemCount === 1 ? 'item' : 'items'} • ₹
                  {(quote.totalPaise / 100).toFixed(2)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearCart}
                aria-label="Clear cart"
                className="rounded-full p-2 text-[var(--text-secondary)] hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <Link
                href="/checkout"
                className="rounded-full bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white"
              >
                Checkout
              </Link>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
