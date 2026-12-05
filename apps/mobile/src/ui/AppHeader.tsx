import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { ar } from '../copy/ar';
import { formatDayLong } from '../domain/format';
import type { DayKey } from '../domain/time';
import { EchoMark } from './EchoMark';
import { GearIcon } from './GearIcon';
import { useSaveStatus } from './SaveStatus';
import { T } from './Text';
import { useTheme } from './ThemeContext';
import { minTouch } from './theme';

/** Prototype header: echo mark, wordmark, date and save status, plus the settings gear (DESIGN.md §2). */
export function AppHeader({ dayKey }: { dayKey: DayKey }) {
  const { colors, accent } = useTheme();
  const { state } = useSaveStatus();
  const saveColor = state === 'ok' ? colors.good : state === 'err' ? colors.bad : colors.muted;
  return (
    <View style={styles.row}>
      <EchoMark color={accent} />
      <T variant="wordmark" accessibilityRole="header">
        {ar.brand}
      </T>
      <View style={styles.meta}>
        <T variant="why" muted>
          {formatDayLong(dayKey)}
        </T>
        <T variant="small" style={{ color: saveColor }} accessibilityLiveRegion="polite">
          {ar.save[state]}
        </T>
      </View>
      <Link href="/settings" asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={ar.settings.open} style={styles.gear} hitSlop={4}>
          <GearIcon color={colors.muted} />
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 18, paddingBottom: 10 },
  // Pushed to the end edge (left in RTL), texts aligned to that edge, as in the prototype.
  meta: { marginStart: 'auto', alignItems: 'flex-end', gap: 2 },
  gear: { width: minTouch, height: minTouch, alignItems: 'center', justifyContent: 'center' },
});
