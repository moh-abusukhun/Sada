import type { ReactNode } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { maxContentWidth, space } from './theme';

/** The prototype's single narrow column: max 600 wide, 14 between cards. */
export function Screen({ children }: { children: ReactNode }) {
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: space.page,
    paddingTop: 4,
    paddingBottom: 24,
    gap: space.cardGap,
  },
});
