import { StyleSheet, View } from 'react-native';
import { ar } from '../copy/ar';
import { T } from './Text';

export function DbErrorScreen() {
  return (
    <View style={styles.wrap}>
      <T variant="body" accessibilityRole="alert">
        {ar.dbError}
      </T>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { flex: 1, justifyContent: 'center', padding: 24 } });
