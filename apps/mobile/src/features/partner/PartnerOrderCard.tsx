import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { GlassCard } from '../../components/glass/GlassCard';
import { SpringPressable } from '../../components/glass/SpringPressable';
import { GLASS_TOKENS } from '../../theme/glass';

interface PartnerOrderCardProps {
  orderNumber: string;
  itemsSummary: string;
  totalPaise: number;
  onAccept: () => void;
  onReject: () => void;
}

export function PartnerOrderCard({
  orderNumber,
  itemsSummary,
  totalPaise,
  onAccept,
  onReject,
}: PartnerOrderCardProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = GLASS_TOKENS[scheme];

  return (
    <GlassCard>
      <Text style={[styles.title, { color: tokens.textPrimary }]}>
        {orderNumber} • ₹{(totalPaise / 100).toFixed(2)}
      </Text>
      <Text style={[styles.sub, { color: tokens.textSecondary }]}>
        {itemsSummary}
      </Text>
      <View style={styles.row}>
        <SpringPressable
          onPress={onReject}
          style={{ ...styles.btn, borderColor: tokens.glassBorder, borderWidth: 1 }}
        >
          <Text style={{ color: tokens.textPrimary, fontWeight: '600' }}>Reject</Text>
        </SpringPressable>
        <SpringPressable
          onPress={onAccept}
          style={{ ...styles.btn, backgroundColor: tokens.accent }}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Accept</Text>
        </SpringPressable>
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 16, fontWeight: '700' },
  sub: { marginTop: 4, fontSize: 13 },
  row: { flexDirection: 'row', gap: 10, marginTop: 14 },
  btn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 999 },
});
