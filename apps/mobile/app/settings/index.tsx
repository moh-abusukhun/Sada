import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ar } from '../../src/copy/ar';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';
import { useTheme } from '../../src/ui/ThemeContext';
import { maxContentWidth, minTouch, space } from '../../src/ui/theme';

/** الإعدادات: name, reminders, voice, data and lock arrive in later phases (DESIGN.md §3). */
export default function SettingsScreen() {
  const { colors, accentText } = useTheme();
  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.flex, { backgroundColor: colors.bg }]}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.back}
        >
          <T variant="body" style={{ color: accentText }}>
            {ar.settings.back}
          </T>
        </Pressable>
      </View>
      <Screen>
        <T variant="pageTitle" accessibilityRole="header">
          {ar.settings.title}
        </T>
        <T variant="why" muted>
          {ar.comingSoon}
        </T>
      </Screen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: space.page, paddingTop: 8 },
  back: { minHeight: minTouch, justifyContent: 'center', alignSelf: 'flex-start' },
});
