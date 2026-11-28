import { Injectable, NotFoundException } from '@nestjs/common';
import type { KycStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [
      totalUsers,
      totalCustomers,
      totalPartners,
      totalRiders,
      pendingRestaurants,
      pendingRiders,
      totalOrders,
      recentOrders,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { role: 'CUSTOMER' } }),
      this.prisma.user.count({ where: { role: 'SHOPKEEPER' } }),
      this.prisma.user.count({ where: { role: 'RIDER' } }),
      this.prisma.restaurant.count({ where: { kycStatus: 'PENDING' } }),
      this.prisma.riderProfile.count({ where: { kycStatus: 'PENDING' } }),
      this.prisma.order.count(),
      this.prisma.order.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          orderNumber: true,
          totalPaise: true,
          orderStatus: true,
          paymentMethod: true,
          paymentStatus: true,
          createdAt: true,
          customer: { select: { name: true, phone: true, email: true } },
          restaurant: { select: { name: true } },
        },
      }),
    ]);

    return {
      stats: {
        totalUsers,
        totalCustomers,
        totalPartners,
        totalRiders,
        pendingRestaurants,
        pendingRiders,
        totalOrders,
      },
      recentOrders,
    };
  }

  async listRestaurants(status?: KycStatus) {
    return this.prisma.restaurant.findMany({
      where: status ? { kycStatus: status } : undefined,
      orderBy: [{ kycStatus: 'asc' }, { createdAt: 'desc' }],
      include: {
        owner: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });
  }

  async updateRestaurantKyc(
    restaurantId: string,
    kycStatus: 'APPROVED' | 'REJECTED',
  ) {
    const existing = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Restaurant not found');
    }

    return this.prisma.restaurant.update({
      where: { id: restaurantId },
      data: { kycStatus },
      include: {
        owner: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });
  }

  async listRiders(status?: KycStatus) {
    return this.prisma.riderProfile.findMany({
      where: status ? { kycStatus: status } : undefined,
      orderBy: [{ kycStatus: 'asc' }, { createdAt: 'desc' }],
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });
  }

  async updateRiderKyc(
    riderId: string,
    kycStatus: 'APPROVED' | 'REJECTED',
  ) {
    const existing = await this.prisma.riderProfile.findUnique({
      where: { id: riderId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Rider profile not found');
    }

    return this.prisma.riderProfile.update({
      where: { id: riderId },
      data: { kycStatus },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });
  }

  async listUsers() {
    return this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isPhoneVerified: true,
        isCodBlocked: true,
        createdAt: true,
      },
    });
  }

  async setUserCodBlocked(userId: string, isCodBlocked: boolean) {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { isCodBlocked },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isPhoneVerified: true,
        isCodBlocked: true,
        createdAt: true,
      },
    });
  }
}
