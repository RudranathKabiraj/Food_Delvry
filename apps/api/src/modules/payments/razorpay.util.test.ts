import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from './razorpay.util.js';

describe('Razorpay Signature Verification', () => {
  it('verifies valid checkout payment signature and rejects tampered ones', () => {
    const secret = 'test_secret_123';
    const orderId = 'order_ABC123';
    const paymentId = 'pay_XYZ789';
    const validSig = createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    assert.equal(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
        keySecret: secret,
      }),
      true,
    );

    assert.equal(
      verifyRazorpayPaymentSignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: 'pay_TAMPERED',
        razorpaySignature: validSig,
        keySecret: secret,
      }),
      false,
    );
  });

  it('verifies valid webhook signature against raw body', () => {
    const webhookSecret = 'whsec_test_456';
    const rawBody = JSON.stringify({ event: 'payment.captured' });
    const sig = createHmac('sha256', webhookSecret).update(rawBody).digest('hex');

    assert.equal(
      verifyRazorpayWebhookSignature({
        rawBody,
        signature: sig,
        webhookSecret,
      }),
      true,
    );
  });
});
