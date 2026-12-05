import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, Pressable, StyleSheet } from 'react-native';
import { formatTime, parseTime } from '../services/reminders';
import { T } from './Text';
import { useTheme } from './ThemeContext';
import { minTouch } from './theme';

/** A time of day ("HH:MM"). iOS: the compact system picker; Android: the clock dialog. */
export function TimeField({ value, label, onChange }: { value: string; label: string; onChange: (v: string) => void }) {
  const { colors, accent } = useTheme();
  const { hour, minute } = parseTime(value);
  const date = new Date(2000, 0, 1, hour, minute);
  const pick = (d: Date) => onChange(formatTime(d.getHours(), d.getMinutes()));
  if (Platform.OS === 'ios') {
    return (
      <DateTimePicker
        mode="time"
        display="compact"
        value={date}
        accentColor={accent}
        onValueChange={(_, d) => pick(d)}
        accessibilityLabel={label}
        testID={`time-${label}`}
      />
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${value}`}
      onPress={() =>
        DateTimePickerAndroid.open({ mode: 'time', is24Hour: true, value: date, onValueChange: (_, d) => pick(d) })
      }
      style={[styles.btn, { borderColor: colors.inputLine }]}
      testID={`time-${label}`}
    >
      <T variant="body" style={styles.ltr}>
        {value}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: minTouch, paddingHorizontal: 12, borderWidth: 1, borderRadius: 6, justifyContent: 'center' },
  ltr: { writingDirection: 'ltr', fontVariant: ['tabular-nums'] },
});
