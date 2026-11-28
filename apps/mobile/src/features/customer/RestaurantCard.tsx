import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { GlassCard } from '../../components/glass/GlassCard';
import { SpringPressable } from '../../components/glass/SpringPressable';
import { GLASS_TOKENS } from '../../theme/glass';

interface MobileRestaurantCardProps {
  name: string;
  cuisines: string[];
  etaMins: number;
  rating: number;
  onPress: () => void;
}

export function MobileRestaurantCard({
  name,
  cuisines,
  etaMins,
  rating,
  onPress,
}: MobileRestaurantCardProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = GLASS_TOKENS[scheme];

  return (
    <SpringPressable onPress={onPress}>
      <GlassCard>
        <View style={styles.header}>
          <Text style={[styles.name, { color: tokens.textPrimary }]}>{name}</Text>
          <View style={styles.ratingPill}>
            <Text style={styles.ratingText}>★ {rating.toFixed(1)}</Text>
          </View>
        </View>
        <Text style={[styles.meta, { color: tokens.textSecondary }]}>
          {cuisines.join(' • ')} • {etaMins} mins
        </Text>
      </GlassCard>
    </SpringPressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  name: { fontSize: 17, fontWeight: '700' },
  ratingPill: {
    backgroundColor: '#059669',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ratingText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  meta: { marginTop: 6, fontSize: 13 },
});
