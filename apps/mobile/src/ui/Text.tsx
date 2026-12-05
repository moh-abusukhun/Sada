import { Text, type TextProps, type TextStyle } from 'react-native';
import { type } from './theme';
import { useTheme } from './ThemeContext';

type Variant = keyof typeof type;

/** Text with the app's fonts, colour and right-to-left writing direction. */
export function T({
  variant = 'body',
  muted,
  style,
  ...rest
}: TextProps & { variant?: Variant; muted?: boolean }) {
  const { colors } = useTheme();
  const base: TextStyle = {
    ...type[variant],
    color: muted ? colors.muted : colors.ink,
    // Natural alignment + RTL writing direction puts Arabic on the right
    // whether or not the native RTL flag took effect (see app/_layout.tsx).
    writingDirection: 'rtl',
  };
  return <Text {...rest} style={[base, style]} />;
}
