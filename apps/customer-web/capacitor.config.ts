import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.glassbite.customer',
  appName: 'GlassBite',
  webDir: 'public',
  server: {
    url: process.env.CAPACITOR_SERVER_URL ?? 'http://10.0.2.2:3000',
    cleartext: true,
  },
  ios: {
    contentInset: 'always',
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
