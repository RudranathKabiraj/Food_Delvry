import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleAuth } from 'google-auth-library';
import type { UserRole } from '@food-delvry/shared';
import { PrismaService } from '../../prisma/prisma.service.js';

export interface PushMessagePayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

/**
 * Sends background push notifications via FCM HTTP v1 API (covers Android FCM & iOS APNs through Firebase).
 */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);
  private authClient: GoogleAuth | null = null;
  private projectId: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private ensureFcmClient(): { auth: GoogleAuth; projectId: string } | null {
    if (this.authClient && this.projectId) {
      return { auth: this.authClient, projectId: this.projectId };
    }

    const rawJson = this.config.get<string>('FCM_SERVICE_ACCOUNT_JSON');
    if (!rawJson) {
      return null;
    }

    try {
      const credentials = JSON.parse(rawJson) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      if (!credentials.project_id) {
        this.logger.warn('FCM_SERVICE_ACCOUNT_JSON is missing project_id.');
        return null;
      }
      this.projectId = credentials.project_id;
      this.authClient = new GoogleAuth({
        credentials,
        scopes: ['https://www.googleapis.com/auth/firebase.messaging'],
      });
      return { auth: this.authClient, projectId: this.projectId };
    } catch (err) {
      this.logger.error('Invalid FCM_SERVICE_ACCOUNT_JSON', err);
      return null;
    }
  }

  async registerToken(
    userId: string,
    role: UserRole,
    input: { token: string; platform: string },
  ) {
    return this.prisma.deviceToken.upsert({
      where: { token: input.token },
      create: {
        userId,
        role,
        token: input.token,
        platform: input.platform,
      },
      update: {
        userId,
        role,
        platform: input.platform,
      },
    });
  }

  async unregisterToken(userId: string, token: string) {
    await this.prisma.deviceToken.deleteMany({
      where: { userId, token },
    });
  }

  async sendToUsers(userIds: string[], payload: PushMessagePayload) {
    if (userIds.length === 0) return;

    const tokens = await this.prisma.deviceToken.findMany({
      where: { userId: { in: userIds } },
      select: { token: true },
    });
    if (tokens.length === 0) return;

    const client = this.ensureFcmClient();
    if (!client) {
      this.logger.debug(
        `[DEV PUSH] "${payload.title}" -> ${tokens.length} device(s) (set FCM_SERVICE_ACCOUNT_JSON for live push)`,
      );
      return;
    }

    const accessToken = await client.auth.getAccessToken();
    if (!accessToken) {
      this.logger.warn('Could not obtain FCM access token.');
      return;
    }

    const endpoint = `https://fcm.googleapis.com/v1/projects/${client.projectId}/messages:send`;
    const staleTokens: string[] = [];

    await Promise.all(
      tokens.map(async ({ token }) => {
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message: {
                token,
                notification: {
                  title: payload.title,
                  body: payload.body,
                },
                data: payload.data ?? {},
                android: {
                  priority: 'HIGH',
                  notification: {
                    channel_id: 'glassbite_orders',
                    sound: 'default',
                  },
                },
                apns: {
                  headers: { 'apns-priority': '10' },
                  payload: {
                    aps: {
                      sound: 'default',
                      badge: 1,
                    },
                  },
                },
              },
            }),
          });

          if (!res.ok) {
            const errText = await res.text();
            if (
              res.status === 404 ||
              errText.includes('UNREGISTERED') ||
              errText.includes('NOT_FOUND')
            ) {
              staleTokens.push(token);
            } else {
              this.logger.warn(`FCM send failed (${res.status}): ${errText}`);
            }
          }
        } catch (err) {
          this.logger.warn(`FCM request error: ${String(err)}`);
        }
      }),
    );

    if (staleTokens.length > 0) {
      await this.prisma.deviceToken.deleteMany({
        where: { token: { in: staleTokens } },
      });
    }
  }

  async notifyRestaurantOwner(
    restaurantId: string,
    info: { orderId: string; orderNumber: string; totalPaise?: number },
  ) {
    const restaurant = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: { ownerId: true, name: true },
    });
    if (!restaurant) return;

    const totalText =
      typeof info.totalPaise === 'number'
        ? ` • ₹${Math.round(info.totalPaise / 100)}`
        : '';

    await this.sendToUsers([restaurant.ownerId], {
      title: `New Order ${info.orderNumber}`,
      body: `Tap to accept and start preparing${totalText}`,
      data: {
        type: 'NEW_ORDER',
        orderId: info.orderId,
        orderNumber: info.orderNumber,
      },
    });
  }

  async notifyOnlineRiders(info: {
    orderId: string;
    orderNumber: string;
    restaurantName: string;
    pickupPin: string;
  }) {
    const onlineRiders = await this.prisma.riderProfile.findMany({
      where: { isOnline: true },
      select: { userId: true },
    });
    const riderUserIds = onlineRiders.map((r) => r.userId);
    if (riderUserIds.length === 0) return;

    await this.sendToUsers(riderUserIds, {
      title: `Pickup Ready: ${info.restaurantName}`,
      body: `Order ${info.orderNumber} (PIN ${info.pickupPin}) is ready for pickup`,
      data: {
        type: 'ORDER_READY',
        orderId: info.orderId,
        orderNumber: info.orderNumber,
      },
    });
  }
}
