import { useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import type { UserRole } from '@food-delvry/shared';
import { GlassCard } from '../../components/glass/GlassCard';
import { SpringPressable } from '../../components/glass/SpringPressable';
import { GLASS_TOKENS } from '../../theme/glass';

const ROLES: { id: UserRole; label: string }[] = [
  { id: 'CUSTOMER', label: 'Customer' },
  { id: 'SHOPKEEPER', label: 'Partner' },
  { id: 'RIDER', label: 'Rider' },
];

interface LoginScreenProps {
  onGooglePress: (role: UserRole) => void;
}

export function LoginScreen({ onGooglePress }: LoginScreenProps) {
  const [role, setRole] = useState<UserRole>('CUSTOMER');
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = GLASS_TOKENS[scheme];

  return (
    <GlassCard>
      <Text style={[styles.title, { color: tokens.textPrimary }]}>
        Sign in to GlassBite
      </Text>
      <Text style={[styles.subtitle, { color: tokens.textSecondary }]}>
        Select your role to continue
      </Text>

      <View style={styles.rolesRow}>
        {ROLES.map((item) => {
          const active = item.id === role;
          return (
            <SpringPressable
              key={item.id}
              onPress={() => setRole(item.id)}
              style={{
                ...styles.rolePill,
                backgroundColor: active ? tokens.accent : 'transparent',
                borderColor: tokens.glassBorder,
              }}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : tokens.textPrimary,
                  fontWeight: '600',
                  fontSize: 13,
                }}
              >
                {item.label}
              </Text>
            </SpringPressable>
          );
        })}
      </View>

      <SpringPressable
        onPress={() => onGooglePress(role)}
        style={{ ...styles.googleBtn, backgroundColor: tokens.accent }}
      >
        <Text style={styles.googleBtnText}>Continue with Google</Text>
      </SpringPressable>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '700' },
  subtitle: { marginTop: 4, fontSize: 14 },
  rolesRow: { flexDirection: 'row', gap: 8, marginTop: 18 },
  rolePill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  googleBtn: {
    marginTop: 20,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  googleBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
