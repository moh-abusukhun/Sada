import { Pressable, StyleSheet, View } from 'react-native';
import { T } from './Text';
import { useTheme } from './ThemeContext';
import { minTouch, radius } from './theme';

export interface SegmentOption<V extends string> {
  value: V;
  label: string;
}

/** Prototype `.seg`: equal segments; the selected one is filled with the phase colour. */
export function Segmented<V extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly SegmentOption<V>[];
  value: V;
  onChange: (v: V) => void;
}) {
  const { colors, accent } = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[styles.seg, { borderColor: colors.inputLine, backgroundColor: colors.surface }]}
    >
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            onPress={() => onChange(o.value)}
            style={[
              styles.btn,
              i > 0 && { borderStartWidth: 1, borderStartColor: colors.line },
              on && { backgroundColor: accent },
            ]}
          >
            <T variant="body" style={[styles.label, { color: on ? colors.on : colors.muted }]}>
              {o.label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: 'row', borderWidth: 1, borderRadius: radius.card, overflow: 'hidden' },
  btn: {
    flex: 1,
    minHeight: minTouch,
    paddingVertical: 9,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: 'IBMPlexSansArabic_500Medium', textAlign: 'center' },
});
