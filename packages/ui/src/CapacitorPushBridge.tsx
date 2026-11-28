'use client';

import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';

let listenersBound = false;

/**
 * Requests notification permissions on Capacitor native (Android FCM / iOS APNs),
 * registers the device token with the backend, and binds foreground/tap handlers.
 */
export async function registerCapacitorPush(
  accessToken: string,
  apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1',
): Promise<void> {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return;
  }

  try {
    let permStatus = await PushNotifications.checkPermissions();
    if (permStatus.receive === 'prompt') {
      permStatus = await PushNotifications.requestPermissions();
    }
    if (permStatus.receive !== 'granted') {
      return;
    }

    if (Capacitor.getPlatform() === 'android') {
      await PushNotifications.createChannel({
        id: 'glassbite_orders',
        name: 'Order & Delivery Alerts',
        description: 'Real-time new order and pickup notifications',
        importance: 5,
        visibility: 1,
        sound: 'default',
        vibration: true,
      });
    }

    if (!listenersBound) {
      listenersBound = true;

      await PushNotifications.addListener('registration', async (token) => {
        try {
          await fetch(`${apiBase}/push/register`, {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${accessToken}`,
            },
            body: JSON.stringify({
              token: token.value,
              platform: Capacitor.getPlatform() === 'ios' ? 'ios' : 'android',
            }),
          });
        } catch {
          // Will retry on next app open or auth refresh
        }
      });

      await PushNotifications.addListener('registrationError', () => {
        // Non-fatal if Firebase google-services.json is not yet added
      });

      await PushNotifications.addListener(
        'pushNotificationActionPerformed',
        () => {
          window.focus();
        },
      );
    }

    await PushNotifications.register();
  } catch {
    // Native push unavailable in current runtime
  }
}

export function CapacitorPushBridge({
  accessToken,
  apiBase,
}: {
  accessToken?: string | null;
  apiBase?: string;
}) {
  useEffect(() => {
    if (!accessToken) return;
    void registerCapacitorPush(accessToken, apiBase);
  }, [accessToken, apiBase]);

  return null;
}
