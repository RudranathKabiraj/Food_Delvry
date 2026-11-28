import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  assertValidOrderTransition,
  type OrderStatus,
} from '@food-delvry/shared';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';

@Injectable()
export class PartnerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payments: PaymentsService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async getOwnedRestaurant(ownerId: string) {
    const restaurant = await this.prisma.restaurant.findFirst({
      where: { ownerId },
      include: {
        categories: {
          orderBy: { sortOrder: 'asc' },
          include: { items: { orderBy: { name: 'asc' } } },
        },
      },
    });
    if (!restaurant) {
      throw new NotFoundException('No restaurant found for this partner');
    }
    return restaurant;
  }

  async toggleStoreOpen(ownerId: string, isOpen: boolean) {
    const store = await this.getOwnedRestaurant(ownerId);
    return this.prisma.restaurant.update({
      where: { id: store.id },
      data: { isOpen },
    });
  }

  async listOrders(ownerId: string, status?: OrderStatus) {
    const store = await this.getOwnedRestaurant(ownerId);
    return this.prisma.order.findMany({
      where: {
        restaurantId: store.id,
        ...(status ? { orderStatus: status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async acceptOrder(ownerId: string, orderId: string) {
    const store = await this.getOwnedRestaurant(ownerId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurantId: store.id },
    });
    if (!order) throw new NotFoundException('Order not found');

    assertValidOrderTransition(order.orderStatus as OrderStatus, 'PREPARING');
    const updated = await this.prisma.order.update({
      where: { id: order.id },
      data: { orderStatus: 'PREPARING' },
    });
    this.realtime.emitOrderUpdate(order.id, { orderStatus: 'PREPARING' });
    return updated;
  }

  async rejectOrder(ownerId: string, orderId: string, reason: string) {
    const store = await this.getOwnedRestaurant(ownerId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurantId: store.id },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    assertValidOrderTransition(order.orderStatus as OrderStatus, 'CANCELLED');

    const paidPayment = order.payments.find(
      (p) => p.gateway === 'RAZORPAY' && p.status === 'PAID' && p.gatewayPaymentId,
    );

    if (paidPayment?.gatewayPaymentId) {
      await this.payments.refundPayment(
        paidPayment.gatewayPaymentId,
        paidPayment.amountPaise,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (paidPayment) {
        await tx.payment.update({
          where: { id: paidPayment.id },
          data: { status: 'REFUNDED' },
        });
      }
      return tx.order.update({
        where: { id: order.id },
        data: {
          orderStatus: 'CANCELLED',
          cancelReason: reason,
          ...(paidPayment ? { paymentStatus: 'REFUNDED' } : {}),
        },
      });
    });

    this.realtime.emitOrderUpdate(order.id, { orderStatus: 'CANCELLED' });
    return updated;
  }

  async markReady(ownerId: string, orderId: string) {
    const store = await this.getOwnedRestaurant(ownerId);
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurantId: store.id },
    });
    if (!order) throw new NotFoundException('Order not found');

    assertValidOrderTransition(
      order.orderStatus as OrderStatus,
      'READY_FOR_PICKUP',
    );
    const updated = await this.prisma.order.update({
      where: { id: order.id },
      data: { orderStatus: 'READY_FOR_PICKUP' },
    });
    this.realtime.emitOrderUpdate(order.id, {
      orderStatus: 'READY_FOR_PICKUP',
    });
    const suffix = order.orderNumber.replace(/^GB-/, '');
    const pickupPin = String(
      1000 +
        (order.orderNumber
          .split('')
          .reduce((acc, ch) => acc + ch.charCodeAt(0) * 17, 0) %
          9000),
    );
    const snapshotItems = Array.isArray(order.itemsSnapshotJson)
      ? (order.itemsSnapshotJson as { name?: string; quantity?: number }[])
      : [];
    this.realtime.emitOrderReadyForPickup({
      orderId: order.id,
      orderNumber: order.orderNumber,
      restaurantId: store.id,
      restaurantName: store.name,
      pickupPin,
      items: snapshotItems.map((item, idx) => ({
        itemCode: `ITEM-${suffix}-${idx + 1}`,
        name: item.name ?? 'Menu Item',
        quantity: item.quantity ?? 1,
      })),
      readyAt: new Date().toISOString(),
    });
    return updated;
  }

  async createMenuItem(
    ownerId: string,
    input: {
      categoryId: string;
      name: string;
      description?: string;
      pricePaise: number;
      isVeg: boolean;
    },
  ) {
    if (!Number.isInteger(input.pricePaise) || input.pricePaise <= 0) {
      throw new BadRequestException('pricePaise must be a positive integer');
    }
    const store = await this.getOwnedRestaurant(ownerId);
    return this.prisma.menuItem.create({
      data: {
        restaurantId: store.id,
        categoryId: input.categoryId,
        name: input.name,
        description: input.description,
        pricePaise: input.pricePaise,
        isVeg: input.isVeg,
      },
    });
  }

  async toggleItemAvailability(
    ownerId: string,
    itemId: string,
    isAvailable: boolean,
  ) {
    const store = await this.getOwnedRestaurant(ownerId);
    const updated = await this.prisma.menuItem.updateMany({
      where: { id: itemId, restaurantId: store.id },
      data: { isAvailable },
    });
    if (updated.count === 0) throw new NotFoundException('Menu item not found');
    return { itemId, isAvailable };
  }

  async getEarningsSummary(ownerId: string) {
    const store = await this.getOwnedRestaurant(ownerId);
    const delivered = await this.prisma.order.findMany({
      where: { restaurantId: store.id, orderStatus: 'DELIVERED' },
      select: { subtotalPaise: true },
    });

    const grossPaise = delivered.reduce((s, o) => s + o.subtotalPaise, 0);
    const commissionPaise = Math.round(
      (grossPaise * store.commissionBps) / 10_000,
    );
    return {
      deliveredOrders: delivered.length,
      grossPaise,
      commissionPaise,
      netPayoutPaise: grossPaise - commissionPaise,
    };
  }
}
