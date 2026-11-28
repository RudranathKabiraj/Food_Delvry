import {
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Razorpay from 'razorpay';
import { assertValidOrderTransition, type OrderStatus } from '@food-delvry/shared';
import { PrismaService } from '../../prisma/prisma.service.js';
import { verifyRazorpayWebhookSignature } from './razorpay.util.js';

@Injectable()
export class PaymentsService {
  private client: Razorpay | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private getClient(): Razorpay {
    if (this.client) return this.client;
    const keyId = this.config.get<string>('RAZORPAY_KEY_ID');
    const keySecret = this.config.get<string>('RAZORPAY_KEY_SECRET');
    if (!keyId || !keySecret) {
      throw new InternalServerErrorException('Razorpay keys are not configured');
    }
    this.client = new Razorpay({ key_id: keyId, key_secret: keySecret });
    return this.client;
  }

  async createGatewayOrder(params: {
    amountPaise: number;
    receipt: string;
  }) {
    const rzp = this.getClient();
    return rzp.orders.create({
      amount: params.amountPaise,
      currency: 'INR',
      receipt: params.receipt,
    });
  }

  async refundPayment(gatewayPaymentId: string, amountPaise: number) {
    const rzp = this.getClient();
    return rzp.payments.refund(gatewayPaymentId, { amount: amountPaise });
  }

  async handleWebhook(params: {
    rawBody: Buffer;
    signature: string;
    eventId: string;
    payload: {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
      };
    };
  }) {
    const webhookSecret = this.config.get<string>('RAZORPAY_WEBHOOK_SECRET');
    if (!webhookSecret) {
      throw new InternalServerErrorException('Razorpay webhook secret missing');
    }

    const valid = verifyRazorpayWebhookSignature({
      rawBody: params.rawBody,
      signature: params.signature,
      webhookSecret,
    });
    if (!valid) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    // Strict idempotency: skip if eventId was already processed
    const existing = await this.prisma.webhookEvent.findUnique({
      where: { eventId: params.eventId },
    });
    if (existing) {
      return { status: 'duplicate_ignored' };
    }

    const eventType = params.payload.event ?? 'unknown';
    const paymentEntity = params.payload.payload?.payment?.entity;

    await this.prisma.$transaction(async (tx) => {
      await tx.webhookEvent.create({
        data: {
          eventId: params.eventId,
          eventType,
          payloadJson: params.payload as object,
        },
      });

      if (
        eventType === 'payment.captured' &&
        paymentEntity?.order_id &&
        paymentEntity?.id
      ) {
        const payment = await tx.payment.findUnique({
          where: { gatewayOrderId: paymentEntity.order_id },
          include: { order: true },
        });

        if (payment && payment.status !== 'PAID') {
          await tx.payment.update({
            where: { id: payment.id },
            data: {
              gatewayPaymentId: paymentEntity.id,
              status: 'PAID',
            },
          });

          if (payment.order.orderStatus === 'PENDING_PAYMENT') {
            assertValidOrderTransition(
              payment.order.orderStatus as OrderStatus,
              'PLACED',
            );
            await tx.order.update({
              where: { id: payment.orderId },
              data: {
                paymentStatus: 'PAID',
                orderStatus: 'PLACED',
                placedAt: new Date(),
              },
            });
          }
        }
      }
    });

    return { status: 'processed' };
  }
}
