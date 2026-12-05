import { StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { formatDayLong, formatWeekdayNarrow } from '../../domain/format';
import type { WeekColumn } from '../../domain/insight';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';
import { fonts } from '../../ui/theme';

/** Prototype `.week`: seven columns, evidence bar, morning/evening dots, narrow weekday. */
export function WeekChart({ columns }: { columns: WeekColumn[] }) {
  const { colors, accent } = useTheme();
  return (
    <View style={styles.week}>
      {columns.map((c) => (
        <View
          key={c.date}
          style={styles.col}
          accessible
          accessibilityLabel={ar.insight.week.columnLabel(formatDayLong(c.date), c.evidence, c.morning, c.evening)}
          testID={`week-${c.date}`}
        >
          <T variant="small" muted style={styles.v}>
            {c.evidence ? String(c.evidence) : ''}
          </T>
          <View style={[styles.bar, { height: c.barHeight, backgroundColor: c.evidence ? accent : colors.line }]} />
          <View style={styles.dots}>
            {[c.morning, c.evening].map((on, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  { borderColor: on ? colors.ink : colors.muted, backgroundColor: on ? colors.ink : 'transparent' },
                ]}
              />
            ))}
          </View>
          <T
            variant="small"
            muted={!c.isToday}
            style={[styles.d, c.isToday ? { fontFamily: fonts.bodySemiBold } : null]}
          >
            {formatWeekdayNarrow(c.date)}
          </T>
        </View>
      ))}
    </View>
  );
}

/** Prototype `.stats`: three tiles, big number over a small label. */
export function Stats({ items }: { items: { value: string; label: string }[] }) {
  const { colors } = useTheme();
  return (
    <View style={styles.stats}>
      {items.map((s) => (
        <View
          key={s.label}
          style={[styles.tile, { backgroundColor: colors.bg }]}
          accessible
          accessibilityLabel={`${s.value} ${s.label}`}
        >
          <T variant="pageTitle" style={styles.num}>
            {s.value}
          </T>
          <T variant="small" muted style={styles.label}>
            {s.label}
          </T>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  col: { flex: 1, alignItems: 'center', gap: 4 },
  v: { height: 16, textAlign: 'center', fontVariant: ['tabular-nums'] },
  bar: { width: '60%', maxWidth: 30, minHeight: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  dots: { flexDirection: 'row', gap: 3 },
  dot: { width: 7, height: 7, borderRadius: 3.5, borderWidth: 1 },
  d: { fontSize: 13, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, borderRadius: 6, padding: 10, alignItems: 'center' },
  num: { fontSize: 24, lineHeight: 29, textAlign: 'center', fontVariant: ['tabular-nums'] },
  label: { fontSize: 13, textAlign: 'center' },
});
