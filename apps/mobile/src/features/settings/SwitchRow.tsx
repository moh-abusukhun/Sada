import type { ReactNode } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';
import { minTouch } from '../../ui/theme';

/** Label, optional extra control, and a switch, on one row. */
export function SwitchRow({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: boolean;
  onChange: (on: boolean) => void;
  children?: ReactNode;
}) {
  const { colors, accent } = useTheme();
  return (
    <View style={styles.row}>
      <T variant="body" style={styles.grow}>
        {label}
      </T>
      {children}
      <Switch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: accent, false: colors.inputLine }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: minTouch },
  grow: { flex: 1 },
});
