import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../auth/decorators/current-user.decorator.js';
import { PushService } from './push.service.js';

const RegisterDeviceSchema = z.object({
  token: z.string().min(10).max(512),
  platform: z.enum(['android', 'ios', 'web']).default('android'),
});

const UnregisterDeviceSchema = z.object({
  token: z.string().min(10).max(512),
});

@Controller('push')
@UseGuards(JwtAuthGuard)
export class PushController {
  constructor(private readonly pushService: PushService) {}

  @Post('register')
  @HttpCode(HttpStatus.OK)
  async register(
    @CurrentUser() user: AuthUserPayload,
    @Body() body: unknown,
  ) {
    const parsed = RegisterDeviceSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    await this.pushService.registerToken(user.sub, user.role, parsed.data);
    return { registered: true };
  }

  @Delete('register')
  @HttpCode(HttpStatus.NO_CONTENT)
  async unregister(
    @CurrentUser() user: AuthUserPayload,
    @Body() body: unknown,
  ) {
    const parsed = UnregisterDeviceSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    await this.pushService.unregisterToken(user.sub, parsed.data.token);
  }
}
