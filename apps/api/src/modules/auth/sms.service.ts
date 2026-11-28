import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type SmsProvider = 'twilio' | 'msg91' | 'console';

export interface SmsSendResult {
  provider: SmsProvider;
  delivered: boolean;
}

/**
 * Dispatches 6-digit OTP SMS messages via Twilio, MSG91 (+91 DLT), or dev console fallback.
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);

  constructor(private readonly config: ConfigService) {}

  resolveProvider(): SmsProvider {
    const explicit = (this.config.get<string>('SMS_PROVIDER') ?? '')
      .trim()
      .toLowerCase();
    if (explicit === 'twilio' || explicit === 'msg91' || explicit === 'console') {
      return explicit;
    }
    if (
      this.config.get<string>('TWILIO_ACCOUNT_SID') &&
      this.config.get<string>('TWILIO_AUTH_TOKEN')
    ) {
      return 'twilio';
    }
    if (
      this.config.get<string>('MSG91_AUTH_KEY') &&
      this.config.get<string>('MSG91_TEMPLATE_ID')
    ) {
      return 'msg91';
    }
    return 'console';
  }

  async sendOtp(phoneE164: string, otp: string): Promise<SmsSendResult> {
    const provider = this.resolveProvider();

    if (provider === 'twilio') {
      await this.sendViaTwilio(phoneE164, otp);
      return { provider, delivered: true };
    }

    if (provider === 'msg91') {
      await this.sendViaMsg91(phoneE164, otp);
      return { provider, delivered: true };
    }

    if (this.config.get<string>('NODE_ENV') === 'production') {
      throw new ServiceUnavailableException(
        'SMS provider is not configured for production.',
      );
    }

    this.logger.warn(
      `[DEV SMS] OTP for ${phoneE164} is ${otp} (set TWILIO_* or MSG91_* env vars for live SMS)`,
    );
    return { provider: 'console', delivered: false };
  }

  private async sendViaTwilio(phoneE164: string, otp: string): Promise<void> {
    const sid = this.config.getOrThrow<string>('TWILIO_ACCOUNT_SID');
    const token = this.config.getOrThrow<string>('TWILIO_AUTH_TOKEN');
    const messagingServiceSid = this.config.get<string>(
      'TWILIO_MESSAGING_SERVICE_SID',
    );
    const fromNumber = this.config.get<string>('TWILIO_FROM_NUMBER');

    if (!messagingServiceSid && !fromNumber) {
      throw new ServiceUnavailableException(
        'Configure TWILIO_FROM_NUMBER or TWILIO_MESSAGING_SERVICE_SID.',
      );
    }

    const params = new URLSearchParams({
      To: phoneE164,
      Body: `Your GlassBite verification code is ${otp}. Valid for 5 minutes. Do not share it with anyone.`,
    });
    if (messagingServiceSid) {
      params.set('MessagingServiceSid', messagingServiceSid);
    } else if (fromNumber) {
      params.set('From', fromNumber);
    }

    const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      },
    );

    if (!res.ok) {
      const errText = await res.text();
      this.logger.error(`Twilio SMS failed (${res.status}): ${errText}`);
      throw new ServiceUnavailableException(
        'Could not deliver SMS OTP right now. Please try again.',
      );
    }
  }

  private async sendViaMsg91(phoneE164: string, otp: string): Promise<void> {
    const authKey = this.config.getOrThrow<string>('MSG91_AUTH_KEY');
    const templateId = this.config.getOrThrow<string>('MSG91_TEMPLATE_ID');
    const mobile = phoneE164.replace(/^\+/, '');

    const res = await fetch('https://control.msg91.com/api/v5/flow/', {
      method: 'POST',
      headers: {
        authkey: authKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        template_id: templateId,
        recipients: [{ mobiles: mobile, var1: otp, otp }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      this.logger.error(`MSG91 SMS failed (${res.status}): ${errText}`);
      throw new ServiceUnavailableException(
        'Could not deliver SMS OTP right now. Please try again.',
      );
    }
  }
}
