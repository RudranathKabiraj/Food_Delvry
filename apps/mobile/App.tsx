import { useState } from 'react';
import { SafeAreaView, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GlassCard } from './src/components/glass/GlassCard';
import { FloatingGlassTabBar } from './src/components/glass/FloatingGlassTabBar';
import { GLASS_TOKENS } from './src/theme/glass';

const TABS = [
  { id: 'home', label: 'Explore' },
  { id: 'orders', label: 'Orders' },
  { id: 'profile', label: 'Profile' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const tokens = GLASS_TOKENS[scheme];

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: tokens.canvas }]}>
      <StatusBar style="auto" />
      <View style={styles.container}>
        <GlassCard>
          <Text style={[styles.title, { color: tokens.textPrimary }]}>
            GlassBite Mobile
          </Text>
          <Text style={[styles.subtitle, { color: tokens.textSecondary }]}>
            Liquid Glass UI Kit • Active Tab: {activeTab}
          </Text>
        </GlassCard>
      </View>
      <FloatingGlassTabBar tabs={TABS} activeId={activeTab} onSelect={setActiveTab} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  container: {
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
  },
});
