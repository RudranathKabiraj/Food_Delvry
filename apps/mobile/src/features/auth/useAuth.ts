import { useCallback, useState } from 'react';
import type { UserRole } from '@food-delvry/shared';

const API_BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

export interface MobileAuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export function useMobileAuth() {
  const [user, setUser] = useState<MobileAuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loginWithGoogle = useCallback(async (idToken: string, role: UserRole) => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/google`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, role }),
      });
      if (!res.ok) {
        throw new Error(await res.text());
      }
      const data = (await res.json()) as {
        user: MobileAuthUser;
        accessToken: string;
      };
      setUser(data.user);
      setAccessToken(data.accessToken);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (accessToken) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      }).catch(() => undefined);
    }
    setUser(null);
    setAccessToken(null);
  }, [accessToken]);

  return { user, accessToken, loading, loginWithGoogle, logout };
}
