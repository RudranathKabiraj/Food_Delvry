import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  assertValidOrderTransition,
  type OrderStatus,
  type RiderLocationDto,
} from '@food-delvry/shared';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';

@Injectable()
export class RidersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {}

  private async getProfile(userId: string) {
    const profile = await this.prisma.riderProfile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new NotFoundException('Rider profile not found');
    }
    return profile;
  }

  async setOnlineStatus(userId: string, isOnline: boolean) {
    const profile = await this.getProfile(userId);
    return this.prisma.riderProfile.update({
      where: { id: profile.id },
      data: { isOnline },
    });
  }

  async updateLocation(userId: string, dto: RiderLocationDto) {
    const profile = await this.getProfile(userId);
    await this.prisma.riderProfile.update({
      where: { id: profile.id },
      data: { currentLat: dto.lat, currentLng: dto.lng },
    });

    const activeDelivery = await this.prisma.delivery.findFirst({
      where: {
        riderId: profile.id,
        status: { in: ['ACCEPTED', 'ARRIVED_RESTAURANT', 'PICKED_UP'] },
      },
    });
    if (activeDelivery) {
      this.realtime.emitRiderLocation(activeDelivery.orderId, dto);
    }

    return { ok: true };
  }

  listAvailableOrders() {
    return this.prisma.order.findMany({
      where: {
        orderStatus: 'READY_FOR_PICKUP',
        delivery: null,
      },
      include: {
        restaurant: { select: { name: true, address: true, lat: true, lng: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async acceptOrder(userId: string, orderId: string) {
    const profile = await this.prisma.riderProfile.findUnique({
      where: { userId },
      include: { user: { select: { name: true, phone: true } } },
    });
    if (!profile) {
      throw new NotFoundException('Rider profile not found');
    }
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { delivery: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.delivery) {
      throw new BadRequestException('Order already assigned to a rider');
    }

    const acceptedAt = new Date();
    const delivery = await this.prisma.delivery.create({
      data: {
        orderId,
        riderId: profile.id,
        status: 'ACCEPTED',
        acceptedAt,
      },
    });

    this.realtime.emitRiderAssigned(order.restaurantId, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      riderName: profile.user.name,
      riderPhone: profile.user.phone ?? 'N/A',
      vehicleNumber: profile.vehicleNumber ?? 'KA-01-AB-1234',
      acceptedAt: acceptedAt.toISOString(),
    });

    return delivery;
  }

  async advanceDelivery(
    userId: string,
    deliveryId: string,
    action: 'PICKED_UP' | 'DELIVERED',
  ) {
    const profile = await this.getProfile(userId);
    const delivery = await this.prisma.delivery.findFirst({
      where: { id: deliveryId, riderId: profile.id },
      include: { order: true },
    });
    if (!delivery) throw new NotFoundException('Delivery not found');

    const targetOrderStatus: OrderStatus =
      action === 'PICKED_UP' ? 'OUT_FOR_DELIVERY' : 'DELIVERED';
    assertValidOrderTransition(
      delivery.order.orderStatus as OrderStatus,
      targetOrderStatus,
    );

    const updated = await this.prisma.$transaction(async (tx) => {
      const nextDelivery = await tx.delivery.update({
        where: { id: delivery.id },
        data: {
          status: action,
          ...(action === 'PICKED_UP' ? { pickedUpAt: new Date() } : {}),
          ...(action === 'DELIVERED' ? { deliveredAt: new Date() } : {}),
        },
      });

      const isCodDelivered =
        action === 'DELIVERED' && delivery.order.paymentMethod === 'COD';

      await tx.order.update({
        where: { id: delivery.orderId },
        data: {
          orderStatus: targetOrderStatus,
          ...(isCodDelivered ? { paymentStatus: 'PAID' } : {}),
        },
      });

      if (isCodDelivered) {
        await tx.riderProfile.update({
          where: { id: profile.id },
          data: {
            codCashInHandPaise: { increment: delivery.order.totalPaise },
          },
        });
      }

      return nextDelivery;
    });

    this.realtime.emitOrderUpdate(delivery.orderId, {
      orderStatus: targetOrderStatus,
    });

    return updated;
  }

  async getEarnings(userId: string) {
    const profile = await this.getProfile(userId);
    const completed = await this.prisma.delivery.findMany({
      where: { riderId: profile.id, status: 'DELIVERED' },
      select: { payoutPaise: true, deliveredAt: true },
    });

    const totalEarnedPaise = completed.reduce((s, d) => s + d.payoutPaise, 0);
    return {
      completedCount: completed.length,
      totalEarnedPaise,
      codCashInHandPaise: profile.codCashInHandPaise,
    };
  }
}
