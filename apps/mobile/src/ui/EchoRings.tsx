import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTheme } from './ThemeContext';

const SIZE = 76;
const STILL = [0.36, 0.68, 1];

/**
 * Prototype echo rings: three 1.5 px rings; while playing each scales 0.2→1 and
 * fades over 4.5 s, staggered by 1.5 s. Still when stopped or with reduced motion.
 */
export function EchoRings({ playing }: { playing: boolean }) {
  const { accent } = useTheme();
  const reduced = useReducedMotion();
  const [anims] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));

  useEffect(() => {
    if (!playing || reduced) {
      anims.forEach((a) => a.setValue(0));
      return;
    }
    const loops = anims.map((a, i) =>
      Animated.sequence([
        Animated.delay(i * 1500),
        Animated.loop(
          Animated.timing(a, { toValue: 1, duration: 4500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ),
      ]),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [playing, reduced, anims]);

  const animate = playing && !reduced;
  return (
    <View style={styles.box} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {anims.map((a, i) => (
        <Animated.View
          key={i}
          style={[
            styles.ring,
            { borderColor: accent },
            animate
              ? {
                  transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }],
                  opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.95, 0] }),
                }
              : { transform: [{ scale: STILL[i] }], opacity: 0.3 },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE, alignSelf: 'center', marginVertical: 4 },
  ring: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderWidth: 1.5, borderRadius: SIZE / 2 },
});
