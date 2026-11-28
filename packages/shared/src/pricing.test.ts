import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assertValidOrderTransition,
  canTransitionOrder,
  calculateOrderQuote,
  isCodEligible,
} from './index.js';

describe('Order State Machine', () => {
  it('allows valid forward transitions', () => {
    assert.equal(canTransitionOrder('PENDING_PAYMENT', 'PLACED'), true);
    assert.equal(canTransitionOrder('PLACED', 'PREPARING'), true);
    assert.equal(canTransitionOrder('PREPARING', 'READY_FOR_PICKUP'), true);
    assert.equal(canTransitionOrder('READY_FOR_PICKUP', 'OUT_FOR_DELIVERY'), true);
    assert.equal(canTransitionOrder('OUT_FOR_DELIVERY', 'DELIVERED'), true);
  });

  it('rejects invalid transitions', () => {
    assert.equal(canTransitionOrder('PENDING_PAYMENT', 'DELIVERED'), false);
    assert.equal(canTransitionOrder('DELIVERED', 'CANCELLED'), false);
    assert.throws(() => assertValidOrderTransition('CANCELLED', 'PLACED'));
  });
});

describe('Order Pricing & COD Eligibility', () => {
  it('computes subtotal, 5% GST, discount, and total in integer paise', () => {
    const quote = calculateOrderQuote({
      items: [
        { unitPricePaise: 20000, addonsTotalPaise: 5000, quantity: 2 }, // 50000
      ],
      deliveryFeePaise: 3000,
      platformFeePaise: 500,
      packagingFeePaise: 1500,
      discountPaise: 10000,
      taxRateBps: 500,
    });

    assert.equal(quote.subtotalPaise, 50000);
    assert.equal(quote.discountPaise, 10000);
    assert.equal(quote.taxPaise, 2000); // 5% of 40000
    assert.equal(quote.totalPaise, 47000);
  });

  it('enforces COD eligibility rules', () => {
    assert.equal(
      isCodEligible({ totalPaise: 150000, isPhoneVerified: true }),
      true,
    );
    assert.equal(
      isCodEligible({ totalPaise: 150000, isPhoneVerified: false }),
      false,
    );
    assert.equal(
      isCodEligible({ totalPaise: 250000, isPhoneVerified: true }),
      false,
    );
    assert.equal(
      isCodEligible({ totalPaise: 50000, isPhoneVerified: true, isCodBlocked: true }),
      false,
    );
  });
});
