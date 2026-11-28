import { StyleSheet, Text, useColorScheme } from 'react-native';
import { GlassCard } from '../../components/glass/GlassCard';
import { SpringPressable } from '../../components/glass/SpringPressable';
import { GLASS_TOKENS } from '../../theme/glass';

interface RiderDispatchCardProps {
  orderNumber: string;
  restaurantName: string;
  dropAddress: string;
  payoutPaise: number;
  onAccept: () => void;
}

export function RiderDispatchCard({
  orderNumber,
  restaurantName,
  dropAddress,
  payoutPaise,
  onAccept,
}: RiderDispatchCardProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = GLASS_TOKENS[scheme];

  return (
    <GlassCard>
      <Text style={[styles.title, { color: tokens.textPrimary }]}>
        {orderNumber} • Earn ₹{(payoutPaise / 100).toFixed(0)}
      </Text>
      <Text style={[styles.meta, { color: tokens.textSecondary }]}>
        Pickup: {restaurantName}
      </Text>
      <Text style={[styles.meta, { color: tokens.textSecondary }]}>
        Drop: {dropAddress}
      </Text>
      <SpringPressable
        onPress={onAccept}
        style={{ ...styles.btn, backgroundColor: tokens.accent }}
      >
        <Text style={styles.btnText}>Accept Delivery</Text>
      </SpringPressable>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '700' },
  meta: { marginTop: 4, fontSize: 13 },
  btn: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
  },
  btnText: { color: '#FFFFFF', fontWeight: '700' },
});
