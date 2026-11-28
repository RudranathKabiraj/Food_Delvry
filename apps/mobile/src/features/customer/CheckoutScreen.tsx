import { useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import type { PaymentMethod } from '@food-delvry/shared';
import { GlassCard } from '../../components/glass/GlassCard';
import { SpringPressable } from '../../components/glass/SpringPressable';
import { GLASS_TOKENS } from '../../theme/glass';

interface CheckoutScreenProps {
  totalPaise: number;
  codEligible: boolean;
  onPay: (method: PaymentMethod) => void;
}

export function CheckoutScreen({
  totalPaise,
  codEligible,
  onPay,
}: CheckoutScreenProps) {
  const [method, setMethod] = useState<PaymentMethod>('RAZORPAY');
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = GLASS_TOKENS[scheme];

  return (
    <GlassCard>
      <Text style={[styles.title, { color: tokens.textPrimary }]}>
        Checkout • ₹{(totalPaise / 100).toFixed(2)}
      </Text>

      <View style={styles.row}>
        <SpringPressable
          onPress={() => setMethod('RAZORPAY')}
          style={{
            ...styles.pill,
            backgroundColor: method === 'RAZORPAY' ? tokens.accent : 'transparent',
            borderColor: tokens.glassBorder,
          }}
        >
          <Text
            style={{
              color: method === 'RAZORPAY' ? '#FFFFFF' : tokens.textPrimary,
              fontWeight: '600',
            }}
          >
            Razorpay
          </Text>
        </SpringPressable>

        {codEligible && (
          <SpringPressable
            onPress={() => setMethod('COD')}
            style={{
              ...styles.pill,
              backgroundColor: method === 'COD' ? tokens.accent : 'transparent',
              borderColor: tokens.glassBorder,
            }}
          >
            <Text
              style={{
                color: method === 'COD' ? '#FFFFFF' : tokens.textPrimary,
                fontWeight: '600',
              }}
            >
              COD
            </Text>
          </SpringPressable>
        )}
      </View>

      <SpringPressable
        onPress={() => onPay(method)}
        style={{ ...styles.payBtn, backgroundColor: tokens.accent }}
      >
        <Text style={styles.payText}>
          {method === 'RAZORPAY' ? 'Pay with Razorpay' : 'Place COD Order'}
        </Text>
      </SpringPressable>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', gap: 10, marginTop: 14 },
  pill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  payBtn: {
    marginTop: 18,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  payText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
});
