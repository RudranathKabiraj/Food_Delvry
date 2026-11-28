'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, Minus, Plus } from 'lucide-react';
import {
  calculateOrderQuote,
  isCodEligible,
  type PaymentMethod,
} from '@food-delvry/shared';
import { GlassCard } from '@/components/glass/GlassCard';
import { SpringButton } from '@/components/glass/SpringButton';
import { useCart } from '@/features/customer/CartContext';
import { CheckoutBillCard } from '@/features/customer/CheckoutBillCard';
import { PaymentMethodSelector } from '@/features/customer/PaymentMethodSelector';

export default function CheckoutPage() {
  const { items, restaurantName, updateQuantity, clearCart } = useCart();
  const [couponCode, setCouponCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('RAZORPAY');
  const [instructions, setInstructions] = useState('');
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);

  const quote = useMemo(() => {
    if (items.length === 0) return null;
    const discountPaise = couponCode === 'WELCOME50' ? 5000 : 0;
    return calculateOrderQuote({
      items,
      deliveryFeePaise: 3000,
      platformFeePaise: 500,
      packagingFeePaise: 1500,
      discountPaise,
    });
  }, [items, couponCode]);

  const codEligible = quote
    ? isCodEligible({ totalPaise: quote.totalPaise, isPhoneVerified: true })
    : false;

  const handlePlaceOrder = () => {
    const orderNumber = `GB-${Date.now().toString(36).toUpperCase()}`;
    setPlacedOrderId(orderNumber);
    clearCart();
  };

  if (placedOrderId) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center gap-6 px-6 py-10">
        <GlassCard className="text-center">
          <CheckCircle2 className="mx-auto mb-3 h-12 w-12 text-emerald-500" />
          <h1 className="text-2xl font-bold">Order Placed!</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Order <strong>{placedOrderId}</strong> via{' '}
            <strong>{paymentMethod}</strong> has been sent to the kitchen.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href={`/orders/${placedOrderId}`}>
              <SpringButton>Track Live Order</SpringButton>
            </Link>
            <Link href="/">
              <SpringButton variant="glass">Back to Explore</SpringButton>
            </Link>
          </div>
        </GlassCard>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-4xl flex-col gap-6 px-6 py-8">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Restaurants
      </Link>

      <h1 className="text-2xl font-bold tracking-tight">
        Checkout {restaurantName ? `• ${restaurantName}` : ''}
      </h1>

      {!quote ? (
        <GlassCard className="text-center">
          <p className="text-sm text-[var(--text-secondary)]">
            Your cart is empty. Add items from a restaurant to checkout.
          </p>
          <div className="mt-4">
            <Link href="/">
              <SpringButton>Browse Restaurants</SpringButton>
            </Link>
          </div>
        </GlassCard>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col gap-5">
            <GlassCard className="flex flex-col gap-3">
              <h2 className="text-base font-bold">Your Items</h2>
              {items.map((line) => (
                <div
                  key={line.key}
                  className="flex items-center justify-between gap-3 border-b border-black/5 pb-3 last:border-none last:pb-0 dark:border-white/10"
                >
                  <div>
                    <p className="text-sm font-semibold">{line.name}</p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {[line.variantName, ...line.addonNames]
                        .filter(Boolean)
                        .join(', ') || 'Standard'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => updateQuantity(line.key, -1)}
                      aria-label="Decrease quantity"
                      className="rounded-full bg-black/5 p-1.5 cursor-pointer dark:bg-white/10"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-5 text-center text-sm font-bold">
                      {line.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(line.key, 1)}
                      aria-label="Increase quantity"
                      className="rounded-full bg-black/5 p-1.5 cursor-pointer dark:bg-white/10"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              <input
                type="text"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Cooking instructions (e.g. less spicy, no cutlery)"
                aria-label="Cooking instructions"
                className="mt-2 rounded-2xl bg-black/5 px-4 py-2.5 text-xs outline-none focus:ring-2 focus:ring-[var(--accent)] dark:bg-white/10"
              />
            </GlassCard>

            <PaymentMethodSelector
              selected={paymentMethod}
              onSelect={setPaymentMethod}
              codEligible={codEligible}
            />
          </div>

          <div className="flex flex-col gap-5">
            <CheckoutBillCard
              quote={quote}
              couponCode={couponCode}
              onApplyCoupon={setCouponCode}
            />
            <SpringButton onClick={handlePlaceOrder} className="w-full py-3.5">
              {paymentMethod === 'RAZORPAY'
                ? `Pay ₹${(quote.totalPaise / 100).toFixed(2)} with Razorpay`
                : `Place COD Order • ₹${(quote.totalPaise / 100).toFixed(2)}`}
            </SpringButton>
          </div>
        </div>
      )}
    </main>
  );
}
