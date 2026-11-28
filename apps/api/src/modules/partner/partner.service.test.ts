import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { PartnerService } from './partner.service.js';

describe('PartnerService', () => {
  it('calculates gross, commission, and net payout in integer paise', async () => {
    const fakePrisma = {
      restaurant: {
        findFirst: async () => ({ id: 'rest-1', commissionBps: 1800 }),
      },
      order: {
        findMany: async () => [
          { subtotalPaise: 50000 },
          { subtotalPaise: 30000 },
        ],
      },
    } as never;

    const service = new PartnerService(fakePrisma, {} as never, {} as never);
    const summary = await service.getEarningsSummary('owner-1');

    assert.equal(summary.deliveredOrders, 2);
    assert.equal(summary.grossPaise, 80000);
    assert.equal(summary.commissionPaise, 14400);
    assert.equal(summary.netPayoutPaise, 65600);
  });

  it('triggers Razorpay refund when rejecting a PAID prepaid order', async () => {
    let refundedCall: { paymentId: string; amount: number } | null = null;
    let updatedOrderStatus = '';

    const fakeTx = {
      payment: { update: async () => ({}) },
      order: {
        update: async (args: { data: { orderStatus: string } }) => {
          updatedOrderStatus = args.data.orderStatus;
          return { id: 'ord-1', orderStatus: updatedOrderStatus };
        },
      },
    };

    const fakePrisma = {
      restaurant: {
        findFirst: async () => ({ id: 'rest-1', commissionBps: 1800 }),
      },
      order: {
        findFirst: async () => ({
          id: 'ord-1',
          orderStatus: 'PLACED',
          payments: [
            {
              id: 'pay-1',
              gateway: 'RAZORPAY',
              status: 'PAID',
              gatewayPaymentId: 'pay_rzp_123',
              amountPaise: 50900,
            },
          ],
        }),
      },
      $transaction: async (fn: (tx: typeof fakeTx) => Promise<unknown>) =>
        fn(fakeTx),
    } as never;

    const fakePayments = {
      refundPayment: async (paymentId: string, amount: number) => {
        refundedCall = { paymentId, amount };
      },
    } as never;

    const fakeRealtime = {
      emitOrderUpdate: () => undefined,
    } as never;

    const service = new PartnerService(fakePrisma, fakePayments, fakeRealtime);
    await service.rejectOrder('owner-1', 'ord-1', 'Item out of stock');

    assert.deepEqual(refundedCall, {
      paymentId: 'pay_rzp_123',
      amount: 50900,
    });
    assert.equal(updatedOrderStatus, 'CANCELLED');
  });
});
