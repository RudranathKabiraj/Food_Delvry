import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  CreateOrderSchema,
  VerifyRazorpayPaymentSchema,
} from '@food-delvry/shared';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../auth/decorators/current-user.decorator.js';
import { OrdersService } from './orders.service.js';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('quote')
  quote(@CurrentUser() user: AuthUserPayload, @Body() body: unknown) {
    const parsed = CreateOrderSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.ordersService.computeQuote(user.sub, parsed.data);
  }

  @Post()
  create(@CurrentUser() user: AuthUserPayload, @Body() body: unknown) {
    const parsed = CreateOrderSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.ordersService.createOrder(user.sub, parsed.data);
  }

  @Post(':id/verify-payment')
  verifyPayment(
    @CurrentUser() user: AuthUserPayload,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    const parsed = VerifyRazorpayPaymentSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.ordersService.verifyPayment(user.sub, id, parsed.data);
  }

  @Get()
  list(@CurrentUser() user: AuthUserPayload) {
    return this.ordersService.listCustomerOrders(user.sub);
  }

  @Get(':id')
  getOne(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.ordersService.getOrder(user.sub, id);
  }
}
