import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AddressSchema } from '@food-delvry/shared';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import {
  CurrentUser,
  type AuthUserPayload,
} from '../auth/decorators/current-user.decorator.js';
import { AddressesService } from './addresses.service.js';

@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  @Get()
  list(@CurrentUser() user: AuthUserPayload) {
    return this.addressesService.list(user.sub);
  }

  @Post()
  create(@CurrentUser() user: AuthUserPayload, @Body() body: unknown) {
    const parsed = AddressSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.addressesService.create(user.sub, parsed.data);
  }

  @Patch(':id/default')
  setDefault(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    return this.addressesService.setDefault(user.sub, id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@CurrentUser() user: AuthUserPayload, @Param('id') id: string) {
    await this.addressesService.remove(user.sub, id);
  }
}
