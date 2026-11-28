import { createHmac, timingSafeEqual } from 'node:crypto';

function safeHexEqual(expectedHex: string, actualHex: string): boolean {
  const a = Buffer.from(expectedHex, 'hex');
  const b = Buffer.from(actualHex, 'hex');
  if (a.length === 0 || a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

/**
 * Verifies Razorpay checkout payment signature (order_id|payment_id).
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret: string;
}): boolean {
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = createHmac('sha256', params.keySecret)
    .update(payload)
    .digest('hex');
  return safeHexEqual(expected, params.razorpaySignature);
}

/**
 * Verifies Razorpay webhook X-Razorpay-Signature against raw request body.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: Buffer | string;
  signature: string;
  webhookSecret: string;
}): boolean {
  const expected = createHmac('sha256', params.webhookSecret)
    .update(params.rawBody)
    .digest('hex');
  return safeHexEqual(expected, params.signature);
}
