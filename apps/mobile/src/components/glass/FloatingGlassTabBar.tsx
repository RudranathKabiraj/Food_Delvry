import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { GlassCard } from './GlassCard';
import { SpringPressable } from './SpringPressable';
import { GLASS_TOKENS } from '../../theme/glass';

export interface MobileTabItem {
  id: string;
  label: string;
}

interface FloatingGlassTabBarProps {
  tabs: MobileTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function FloatingGlassTabBar({
  tabs,
  activeId,
  onSelect,
}: FloatingGlassTabBarProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = GLASS_TOKENS[scheme];

  return (
    <GlassCard style={styles.bar} intensity={70}>
      <View style={styles.row}>
        {tabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <SpringPressable
              key={tab.id}
              onPress={() => onSelect(tab.id)}
              style={{
                ...styles.tab,
                backgroundColor: active ? tokens.accent : 'transparent',
              }}
            >
              <Text
                style={{
                  color: active ? '#FFFFFF' : tokens.textPrimary,
                  fontWeight: '600',
                  fontSize: 13,
                }}
              >
                {tab.label}
              </Text>
            </SpringPressable>
          );
        })}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  bar: {
    borderRadius: 999,
    marginHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: 999,
  },
});
