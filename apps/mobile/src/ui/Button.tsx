import { Pressable, StyleSheet, type PressableProps } from 'react-native';
import { T } from './Text';
import { useTheme } from './ThemeContext';
import { fonts, minTouch, radius } from './theme';

type Kind = 'default' | 'primary' | 'danger';

/** Prototype `.btn`: bordered; primary is filled with the phase colour; `sm` is compact. */
export function Button({
  label,
  kind = 'default',
  sm,
  disabled,
  style,
  ...rest
}: Omit<PressableProps, 'children'> & { label: string; kind?: Kind; sm?: boolean }) {
  const { colors, accent } = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={sm ? 7 : 0}
      style={(state) => [
        styles.btn,
        sm && styles.sm,
        {
          backgroundColor: primary ? accent : colors.surface,
          borderColor: primary ? accent : colors.inputLine,
          opacity: disabled ? 0.55 : state.pressed ? 0.8 : 1,
        },
        typeof style === 'function' ? style(state) : style,
      ]}
      {...rest}
    >
      <T
        variant={sm ? 'why' : 'body'}
        style={{
          fontFamily: fonts.bodyMedium,
          textAlign: 'center',
          color: primary ? colors.on : kind === 'danger' ? colors.bad : colors.ink,
        }}
      >
        {label}
      </T>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderWidth: 1,
    borderRadius: radius.control,
    paddingVertical: 8,
    paddingHorizontal: 14,
    minHeight: minTouch,
    justifyContent: 'center',
  },
  sm: { paddingVertical: 4, paddingHorizontal: 10, minHeight: 30 },
});
