import type { ReactNode } from 'react';
import { StyleSheet, useColorScheme, View, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GLASS_TOKENS } from '../../theme/glass';

interface GlassCardProps {
  children: ReactNode;
  style?: ViewStyle;
  intensity?: number;
}

export function GlassCard({ children, style, intensity = 55 }: GlassCardProps) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = GLASS_TOKENS[scheme];

  return (
    <View
      style={[
        styles.wrapper,
        {
          borderColor: tokens.glassBorder,
          backgroundColor: tokens.glassBg,
        },
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint={scheme}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  content: {
    padding: 18,
  },
});
