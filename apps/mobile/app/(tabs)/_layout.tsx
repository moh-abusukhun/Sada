import { useMemo } from 'react';
import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ar } from '../../src/copy/ar';
import { ChatProvider } from '../../src/features/coach/ChatStore';
import { HiddenAudio } from '../../src/features/hidden/HiddenAudio';
import { HiddenOverlay } from '../../src/features/hidden/HiddenMessages';
import { PlayersProvider } from '../../src/features/today/players';
import { TodayStoreProvider, useTodayStore } from '../../src/features/today/TodayStore';
import { useToday } from '../../src/hooks/useToday';
import { AppHeader } from '../../src/ui/AppHeader';
import { TabBar } from '../../src/ui/TabBar';
import { useTheme } from '../../src/ui/ThemeContext';
import { maxContentWidth, space } from '../../src/ui/theme';

export default function TabsLayout() {
  const { colors } = useTheme();
  const { dayKey } = useToday();
  return (
    <TodayStoreProvider dayKey={dayKey}>
      <PlayersProvider>
        <ChatProvider>
          <SafeAreaView edges={['top']} style={[styles.flex, { backgroundColor: colors.bg }]}>
            <View style={styles.header}>
              <AppHeader dayKey={dayKey} />
            </View>
            <Tabs
              tabBar={(props) => <TabBar {...props} />}
              screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.bg } }}
            >
              <Tabs.Screen name="index" options={{ title: ar.tabs.today }} />
              <Tabs.Screen name="journal" options={{ title: ar.tabs.journal }} />
              <Tabs.Screen name="coach" options={{ title: ar.tabs.coach }} />
              <Tabs.Screen name="insight" options={{ title: ar.tabs.insight }} />
            </Tabs>
            <TabsHiddenOverlay />
          </SafeAreaView>
        </ChatProvider>
      </PlayersProvider>
    </TodayStoreProvider>
  );
}

/** F-21 / F-22: your own affirmations, flashed over every tab, or heard under the brown noise. */
function TabsHiddenOverlay() {
  const { data } = useTodayStore();
  const items = useMemo(() => (data?.affirmations ?? []).map((a) => a.text), [data?.affirmations]);
  return (
    <>
      <HiddenOverlay items={items} />
      <HiddenAudio items={items} />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: space.page },
});
