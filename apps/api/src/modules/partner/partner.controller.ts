import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import type { OrderStatus } from '@food-delvry/shared';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../auth/decorators/current-user.decorator.js';
import { PartnerService } from './partner.service.js';

@Controller('partner')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('SHOPKEEPER')
export class PartnerController {
  constructor(private readonly partnerService: PartnerService) {}

  @Get('store')
  getStore(@CurrentUser() user: AuthUserPayload) {
    return this.partnerService.getOwnedRestaurant(user.sub);
  }

  @Patch('store/open')
  toggleOpen(
    @CurrentUser() user: AuthUserPayload,
    @Body('isOpen') isOpen: boolean,
  ) {
    return this.partnerService.toggleStoreOpen(user.sub, Boolean(isOpen));
  }

  @Get('orders')
  listOrders(
    @CurrentUser() user: AuthUserPayload,
    @Query('status') status?: OrderStatus,
  ) {
    return this.partnerService.listOrders(user.sub, status);
  }

  @Patch('orders/:id/accept')
  acceptOrder(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.partnerService.acceptOrder(user.sub, id);
  }

  @Patch('orders/:id/reject')
  rejectOrder(
    @CurrentUser() user: AuthUserPayload,
    @Param('id') id: string,
    @Body('reason') reason = 'Rejected by kitchen',
  ) {
    return this.partnerService.rejectOrder(user.sub, id, reason);
  }

  @Patch('orders/:id/ready')
  markReady(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.partnerService.markReady(user.sub, id);
  }

  @Post('menu-items')
  createItem(
    @CurrentUser() user: AuthUserPayload,
    @Body()
    body: {
      categoryId: string;
      name: string;
      description?: string;
      pricePaise: number;
      isVeg: boolean;
    },
  ) {
    return this.partnerService.createMenuItem(user.sub, body);
  }

  @Patch('menu-items/:id/availability')
  toggleAvailability(
    @CurrentUser() user: AuthUserPayload,
    @Param('id') id: string,
    @Body('isAvailable') isAvailable: boolean,
  ) {
    return this.partnerService.toggleItemAvailability(
      user.sub,
      id,
      Boolean(isAvailable),
    );
  }

  @Get('earnings')
  earnings(@CurrentUser() user: AuthUserPayload) {
    return this.partnerService.getEarningsSummary(user.sub);
  }
}
