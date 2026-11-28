import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { AdminService } from './admin.service.js';

const KycDecisionSchema = z.object({
  kycStatus: z.enum(['APPROVED', 'REJECTED']),
});

const KycFilterSchema = z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional();

const CodBlockSchema = z.object({
  isCodBlocked: z.boolean(),
});

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  getOverview() {
    return this.adminService.getOverview();
  }

  @Get('restaurants')
  listRestaurants(@Query('status') status?: string) {
    const parsed = KycFilterSchema.safeParse(status);
    if (!parsed.success) {
      throw new BadRequestException('Invalid status filter');
    }
    return this.adminService.listRestaurants(parsed.data);
  }

  @Patch('restaurants/:id/kyc')
  updateRestaurantKyc(@Param('id') id: string, @Body() body: unknown) {
    const parsed = KycDecisionSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.adminService.updateRestaurantKyc(id, parsed.data.kycStatus);
  }

  @Get('riders')
  listRiders(@Query('status') status?: string) {
    const parsed = KycFilterSchema.safeParse(status);
    if (!parsed.success) {
      throw new BadRequestException('Invalid status filter');
    }
    return this.adminService.listRiders(parsed.data);
  }

  @Patch('riders/:id/kyc')
  updateRiderKyc(@Param('id') id: string, @Body() body: unknown) {
    const parsed = KycDecisionSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.adminService.updateRiderKyc(id, parsed.data.kycStatus);
  }

  @Get('users')
  listUsers() {
    return this.adminService.listUsers();
  }

  @Patch('users/:id/cod-block')
  setUserCodBlocked(@Param('id') id: string, @Body() body: unknown) {
    const parsed = CodBlockSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.adminService.setUserCodBlocked(id, parsed.data.isCodBlocked);
  }
}
