import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import { distanceKm, estimateDeliveryMins } from './geo.util.js';

export interface DiscoverQuery {
  lat?: number;
  lng?: number;
  search?: string;
  cuisine?: string;
  pureVeg?: boolean;
  maxDistanceKm?: number;
  sortBy?: 'distance' | 'rating';
}

@Injectable()
export class RestaurantsService {
  constructor(private readonly prisma: PrismaService) {}

  async discover(query: DiscoverQuery) {
    const restaurants = await this.prisma.restaurant.findMany({
      where: {
        kycStatus: 'APPROVED',
        isOpen: true,
        ...(query.pureVeg ? { isPureVeg: true } : {}),
        ...(query.cuisine ? { cuisineTags: { has: query.cuisine } } : {}),
        ...(query.search
          ? {
              OR: [
                { name: { contains: query.search, mode: 'insensitive' } },
                { description: { contains: query.search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { ratingAvg: 'desc' },
      take: 50,
    });

    const maxKm = query.maxDistanceKm ?? 12;

    const enriched = restaurants
      .map((r) => {
        const km =
          query.lat !== undefined && query.lng !== undefined
            ? distanceKm(query.lat, query.lng, r.lat, r.lng)
            : 2.5;
        return {
          id: r.id,
          name: r.name,
          description: r.description,
          imageUrl: r.imageUrl,
          cuisineTags: r.cuisineTags,
          address: r.address,
          isPureVeg: r.isPureVeg,
          ratingAvg: r.ratingAvg,
          ratingCount: r.ratingCount,
          packagingFeePaise: r.packagingFeePaise,
          distanceKm: km,
          etaMins: estimateDeliveryMins(r.avgPrepMins, km),
        };
      })
      .filter((r) => r.distanceKm <= maxKm);

    if (query.sortBy === 'distance') {
      enriched.sort((a, b) => a.distanceKm - b.distanceKm);
    }
    return enriched;
  }

  async getRestaurantWithMenu(restaurantId: string) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: {
        categories: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            items: {
              orderBy: { name: 'asc' },
            },
          },
        },
      },
    });

    if (!restaurant) {
      throw new NotFoundException('Restaurant not found');
    }
    return restaurant;
  }
}
