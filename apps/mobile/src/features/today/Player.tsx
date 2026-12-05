import { StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { useKeepAwakeWhile } from '../../services/keepAwake';
import { Button } from '../../ui/Button';
import { Row } from '../../ui/bits';
import { EchoRings } from '../../ui/EchoRings';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';
import { fonts } from '../../ui/theme';
import { usePlayer } from './players';

/**
 * Prototype guided player: echo rings, a numbered list with the current line
 * in bold, and ابدأ / إيقاف. Voice ("استمع") arrives in Phase 6.
 */
export function Player({
  id,
  lines,
  paceMs,
  onDone,
}: {
  id: string;
  lines: readonly string[];
  paceMs: number;
  onDone: () => void;
}) {
  const { colors } = useTheme();
  const p = usePlayer(id, lines.length, paceMs, onDone);
  useKeepAwakeWhile(p.playing, `player-${id}`);
  if (!lines.length) return null;
  return (
    <View style={styles.player} testID={`player-${id}`}>
      <EchoRings playing={p.playing} />
      <View style={styles.lines} accessibilityRole="list">
        {lines.map((line, i) => {
          const cur = i === p.index;
          return (
            <View key={i} style={styles.line}>
              <T variant="body" style={[styles.num, { color: cur ? colors.ink : colors.muted }]}>
                {`${i + 1}.`}
              </T>
              <T
                variant="body"
                accessibilityState={{ selected: cur }}
                style={[
                  styles.text,
                  { color: cur ? colors.ink : colors.muted, fontFamily: cur ? fonts.bodySemiBold : fonts.body },
                ]}
              >
                {line}
              </T>
            </View>
          );
        })}
      </View>
      <Row>
        {p.playing ? (
          <Button label={ar.common.stop} onPress={p.stop} />
        ) : (
          <Button label={ar.common.start} kind="primary" onPress={p.start} />
        )}
      </Row>
    </View>
  );
}

const styles = StyleSheet.create({
  player: { gap: 12 },
  lines: { gap: 6 },
  line: { flexDirection: 'row', gap: 6 },
  num: { minWidth: 18, fontVariant: ['tabular-nums'] },
  text: { flex: 1 },
});
