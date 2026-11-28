import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  assertValidOrderTransition,
  calculateOrderQuote,
  isCodEligible,
  type CreateOrderDto,
  type OrderStatus,
  type VerifyRazorpayPaymentDto,
} from '@food-delvry/shared';
import { PrismaService } from '../../prisma/prisma.service.js';
import { PaymentsService } from '../payments/payments.service.js';
import { verifyRazorpayPaymentSignature } from '../payments/razorpay.util.js';

interface JsonOption {
  id: string;
  name: string;
  pricePaise: number;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paymentsService: PaymentsService,
    private readonly config: ConfigService,
  ) {}

  async computeQuote(userId: string, dto: CreateOrderDto) {
    const [user, restaurant, address, menuItems] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: userId } }),
      this.prisma.restaurant.findUnique({ where: { id: dto.restaurantId } }),
      this.prisma.address.findFirst({
        where: { id: dto.addressId, userId },
      }),
      this.prisma.menuItem.findMany({
        where: {
          restaurantId: dto.restaurantId,
          id: { in: dto.items.map((i) => i.menuItemId) },
          isAvailable: true,
        },
      }),
    ]);

    if (!user) throw new NotFoundException('User not found');
    if (!restaurant || !restaurant.isOpen) {
      throw new BadRequestException('Restaurant is closed or unavailable');
    }
    if (!address) throw new NotFoundException('Delivery address not found');

    const itemMap = new Map(menuItems.map((m) => [m.id, m]));
    const pricedLines = dto.items.map((line) => {
      const dbItem = itemMap.get(line.menuItemId);
      if (!dbItem) {
        throw new BadRequestException(`Menu item ${line.menuItemId} unavailable`);
      }

      const variants = (dbItem.variantsJson as JsonOption[] | null) ?? [];
      const addons = (dbItem.addonsJson as JsonOption[] | null) ?? [];
      const variant = line.variantId
        ? variants.find((v) => v.id === line.variantId)
        : undefined;
      const selectedAddons = addons.filter((a) => line.addonIds.includes(a.id));

      return {
        menuItemId: dbItem.id,
        name: dbItem.name,
        quantity: line.quantity,
        unitPricePaise: dbItem.pricePaise + (variant?.pricePaise ?? 0),
        addonsTotalPaise: selectedAddons.reduce((s, a) => s + a.pricePaise, 0),
        variantName: variant?.name ?? null,
        addonNames: selectedAddons.map((a) => a.name),
      };
    });

    let discountPaise = 0;
    if (dto.couponCode) {
      const coupon = await this.prisma.coupon.findUnique({
        where: { code: dto.couponCode.toUpperCase() },
      });
      if (coupon?.isActive) {
        const preSubtotal = pricedLines.reduce(
          (s, l) => s + (l.unitPricePaise + l.addonsTotalPaise) * l.quantity,
          0,
        );
        if (preSubtotal >= coupon.minOrderPaise) {
          discountPaise =
            coupon.discountType === 'FLAT'
              ? coupon.discountValue
              : Math.round((preSubtotal * coupon.discountValue) / 10_000);
          if (coupon.maxDiscountPaise) {
            discountPaise = Math.min(discountPaise, coupon.maxDiscountPaise);
          }
        }
      }
    }

    const quote = calculateOrderQuote({
      items: pricedLines,
      deliveryFeePaise: 3000,
      platformFeePaise: 500,
      packagingFeePaise: restaurant.packagingFeePaise,
      discountPaise,
    });

    const codAllowed = isCodEligible({
      totalPaise: quote.totalPaise,
      isPhoneVerified: user.isPhoneVerified,
      isCodBlocked: user.isCodBlocked,
    });

    return { quote, pricedLines, address, codAllowed };
  }

  async createOrder(userId: string, dto: CreateOrderDto) {
    const { quote, pricedLines, address, codAllowed } = await this.computeQuote(
      userId,
      dto,
    );

    if (dto.paymentMethod === 'COD' && !codAllowed) {
      throw new BadRequestException('Order is not eligible for Cash on Delivery');
    }

    const orderNumber = `GB-${Date.now().toString(36).toUpperCase()}`;
    const isCod = dto.paymentMethod === 'COD';

    const order = await this.prisma.order.create({
      data: {
        orderNumber,
        customerId: userId,
        restaurantId: dto.restaurantId,
        addressSnapshotJson: address,
        itemsSnapshotJson: pricedLines,
        ...quote,
        paymentMethod: dto.paymentMethod,
        paymentStatus: 'PENDING',
        orderStatus: isCod ? 'PLACED' : 'PENDING_PAYMENT',
        cookingInstructions: dto.cookingInstructions,
        placedAt: isCod ? new Date() : null,
      },
    });

    if (isCod) {
      await this.prisma.payment.create({
        data: {
          orderId: order.id,
          gateway: 'COD',
          amountPaise: quote.totalPaise,
          status: 'PENDING',
        },
      });
      return { order, razorpayOrder: null };
    }

    const rzpOrder = await this.paymentsService.createGatewayOrder({
      amountPaise: quote.totalPaise,
      receipt: orderNumber,
    });

    await this.prisma.payment.create({
      data: {
        orderId: order.id,
        gateway: 'RAZORPAY',
        gatewayOrderId: rzpOrder.id,
        amountPaise: quote.totalPaise,
        status: 'PENDING',
      },
    });

    return { order, razorpayOrder: rzpOrder };
  }

  async verifyPayment(
    userId: string,
    orderId: string,
    dto: VerifyRazorpayPaymentDto,
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, customerId: userId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundException('Order not found');

    const keySecret = this.config.getOrThrow<string>('RAZORPAY_KEY_SECRET');
    const valid = verifyRazorpayPaymentSignature({
      razorpayOrderId: dto.razorpayOrderId,
      razorpayPaymentId: dto.razorpayPaymentId,
      razorpaySignature: dto.razorpaySignature,
      keySecret,
    });
    if (!valid) {
      throw new UnauthorizedException('Invalid Razorpay payment signature');
    }

    assertValidOrderTransition(order.orderStatus as OrderStatus, 'PLACED');

    return this.prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { orderId, gatewayOrderId: dto.razorpayOrderId },
        data: {
          gatewayPaymentId: dto.razorpayPaymentId,
          signature: dto.razorpaySignature,
          status: 'PAID',
        },
      });

      return tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: 'PAID',
          orderStatus: 'PLACED',
          placedAt: new Date(),
        },
      });
    });
  }

  listCustomerOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { customerId: userId },
      orderBy: { createdAt: 'desc' },
      include: { restaurant: { select: { id: true, name: true } } },
    });
  }

  async getOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, customerId: userId },
      include: { restaurant: true, delivery: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }
}
