import { Injectable, NotFoundException } from '@nestjs/common';
import type { AddressDto } from '@food-delvry/shared';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async create(userId: string, dto: AddressDto) {
    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId,
          label: dto.label,
          fullAddress: dto.fullAddress,
          lat: dto.lat,
          lng: dto.lng,
          instructions: dto.instructions,
          isDefault: dto.isDefault ?? false,
        },
      });
    });
  }

  async setDefault(userId: string, addressId: string) {
    const existing = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Address not found');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      return tx.address.update({
        where: { id: addressId },
        data: { isDefault: true },
      });
    });
  }

  async remove(userId: string, addressId: string) {
    const deleted = await this.prisma.address.deleteMany({
      where: { id: addressId, userId },
    });
    if (deleted.count === 0) {
      throw new NotFoundException('Address not found');
    }
  }
}
