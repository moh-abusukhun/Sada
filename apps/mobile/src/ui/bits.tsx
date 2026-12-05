import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { T } from './Text';
import { useTheme } from './ThemeContext';
import { fonts, minTouch, radius } from './theme';

/** A wrapping row of controls (prototype `.row`). */
export function Row({ children, style }: { children: ReactNode; style?: object }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

/** Small rounded label (prototype `.chip`). */
export function Chip({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.chip, { borderColor: colors.line }]}>
      <T variant="small" muted style={styles.tabular}>
        {label}
      </T>
    </View>
  );
}

/** Dashed tappable suggestion (prototype `.chipbtn`). */
export function ChipButton({ label, onPress }: { label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      // 36 pt tall; 4 pt of slop each side makes the 44 pt touch target.
      hitSlop={4}
      style={({ pressed }) => [styles.chipBtn, { borderColor: colors.inputLine, opacity: pressed ? 0.7 : 1 }]}
    >
      <T variant="why">{label}</T>
    </Pressable>
  );
}

/** Status message under a control (prototype `.msg`, role status). Renders nothing when empty. */
export function StatusMsg({ text }: { text?: string | null }) {
  const { accentText } = useTheme();
  if (!text) return null;
  return (
    <T variant="why" accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ color: accentText }}>
      {text}
    </T>
  );
}

/** Highlighted quotation (prototype `.quote`). */
export function Quote({ text }: { text: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.quote, { backgroundColor: colors.bg }]}>
      <T variant="body" style={{ fontFamily: fonts.bodyMedium }}>
        {text}
      </T>
    </View>
  );
}

/** Muted paragraph (prototype `.muted`). */
export function Muted({ children }: { children: ReactNode }) {
  return (
    <T variant="body" muted style={{ fontSize: 15 }}>
      {children}
    </T>
  );
}

/** List of rows on the page background (prototype `.list`). */
export function List({ children }: { children: ReactNode }) {
  return <View style={styles.list}>{children}</View>;
}

export function ListItem({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.item, { backgroundColor: colors.bg }]}>{children}</View>;
}

/** Thin progress bar (prototype `.meter`). */
export function Meter({ percent }: { percent: number }) {
  const { colors, accent } = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={[styles.meter, { backgroundColor: colors.line }]}
    >
      <View style={{ width: `${percent}%`, height: '100%', backgroundColor: accent }} />
    </View>
  );
}

/** Big countdown (prototype `.clock`), always laid out left-to-right. */
export function Clock({ text, label }: { text: string; label: string }) {
  return (
    <View style={styles.clockWrap} accessible accessibilityLabel={`${label} ${text}`} accessibilityRole="timer">
      <T variant="pageTitle" style={styles.clock}>
        {text}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: {
    borderWidth: 1,
    borderRadius: radius.chip,
    paddingHorizontal: 8,
    paddingVertical: 1,
    alignSelf: 'flex-start',
  },
  chipBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.chip,
    paddingVertical: 5,
    paddingHorizontal: 12,
    minHeight: minTouch - 8,
    justifyContent: 'center',
  },
  tabular: { fontVariant: ['tabular-nums'] },
  quote: { borderRadius: radius.control, paddingVertical: 10, paddingHorizontal: 12 },
  list: { gap: 8 },
  item: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    borderRadius: radius.control,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  meter: { height: 5, borderRadius: 9, overflow: 'hidden', marginTop: 6 },
  clockWrap: { direction: 'ltr', alignItems: 'center' },
  clock: { fontSize: 40, lineHeight: 46, fontVariant: ['tabular-nums'], writingDirection: 'ltr', textAlign: 'center' },
});
