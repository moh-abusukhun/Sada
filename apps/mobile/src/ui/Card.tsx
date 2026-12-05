import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { T } from './Text';
import { useTheme } from './ThemeContext';
import { radius, space } from './theme';

/** Prototype card: title with a 3 px phase bar on the start edge, an optional "why" line, body. */
export function Card({ title, why, children }: { title: string; why?: string; children?: ReactNode }) {
  const { colors, accent } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <View style={[styles.titleBar, { borderStartColor: accent }]}>
        <T variant="cardTitle" accessibilityRole="header">
          {title}
        </T>
      </View>
      {why ? (
        <T variant="why" muted>
          {why}
        </T>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.card, padding: space.cardPadding, gap: 12 },
  titleBar: { borderStartWidth: 3, paddingStart: 10 },
});
