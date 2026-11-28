import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { RiderLocationSchema } from '@food-delvry/shared';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../auth/decorators/current-user.decorator.js';
import { RidersService } from './riders.service.js';

@Controller('riders')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('RIDER')
export class RidersController {
  constructor(private readonly ridersService: RidersService) {}

  @Patch('online')
  setOnline(
    @CurrentUser() user: AuthUserPayload,
    @Body('isOnline') isOnline: boolean,
  ) {
    return this.ridersService.setOnlineStatus(user.sub, Boolean(isOnline));
  }

  @Post('location')
  updateLocation(@CurrentUser() user: AuthUserPayload, @Body() body: unknown) {
    const parsed = RiderLocationSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.ridersService.updateLocation(user.sub, parsed.data);
  }

  @Get('available')
  available() {
    return this.ridersService.listAvailableOrders();
  }

  @Post('orders/:orderId/accept')
  accept(
    @CurrentUser() user: AuthUserPayload,
    @Param('orderId') orderId: string,
  ) {
    return this.ridersService.acceptOrder(user.sub, orderId);
  }

  @Patch('deliveries/:id/pickup')
  markPickedUp(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.ridersService.advanceDelivery(user.sub, id, 'PICKED_UP');
  }

  @Patch('deliveries/:id/deliver')
  markDelivered(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.ridersService.advanceDelivery(user.sub, id, 'DELIVERED');
  }

  @Get('earnings')
  earnings(@CurrentUser() user: AuthUserPayload) {
    return this.ridersService.getEarnings(user.sub);
  }
}
