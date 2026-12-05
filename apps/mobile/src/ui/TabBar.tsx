import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { ar } from '../copy/ar';
import { T } from './Text';
import { useTheme } from './ThemeContext';
import { fonts, minTouch } from './theme';

/**
 * Prototype tab bar: text-only tabs, the active one in ink with a phase-coloured
 * top border. In RTL the first tab (اليوم) sits on the right.
 */
export function TabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { colors, accent } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={ar.tabsLabel}
      style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.line, paddingBottom: insets.bottom }]}
    >
      {state.routes.map((route, index) => {
        const focused = state.index === index;
        const { options } = descriptors[route.key];
        const label = typeof options.title === 'string' ? options.title : route.name;
        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={label}
            testID={`tab-${route.name}`}
            onPress={onPress}
            style={[styles.tab, { borderTopColor: focused ? accent : 'transparent' }]}
          >
            <T
              variant="body"
              style={[
                styles.label,
                {
                  color: focused ? colors.ink : colors.muted,
                  fontFamily: focused ? fonts.bodySemiBold : fonts.bodyMedium,
                },
              ]}
            >
              {label}
            </T>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderBottomWidth: 0,
    borderTopStartRadius: 10,
    borderTopEndRadius: 10,
  },
  tab: { flex: 1, minHeight: minTouch, paddingTop: 11, paddingBottom: 12, borderTopWidth: 3, alignItems: 'center' },
  label: { textAlign: 'center' },
});
