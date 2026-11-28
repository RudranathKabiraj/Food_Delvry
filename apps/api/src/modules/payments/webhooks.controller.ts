import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Req,
} from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { PaymentsService } from './payments.service.js';

@Controller('webhooks')
export class WebhooksController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('razorpay')
  @HttpCode(HttpStatus.OK)
  async razorpayWebhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('x-razorpay-signature') signature?: string,
    @Headers('x-razorpay-event-id') eventId?: string,
  ) {
    if (!req.rawBody || !signature) {
      throw new BadRequestException('Missing rawBody or X-Razorpay-Signature');
    }

    return this.paymentsService.handleWebhook({
      rawBody: req.rawBody,
      signature,
      eventId: eventId ?? `${Date.now()}-${signature.slice(0, 12)}`,
      payload: req.body as Record<string, unknown>,
    });
  }
}
