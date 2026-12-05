import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { playClip, type ClipHandle } from '../../services/clipPlayer';
import { useKeepAwakeWhile } from '../../services/keepAwake';
import { Button } from '../../ui/Button';
import { Row, StatusMsg } from '../../ui/bits';
import { EchoRings } from '../../ui/EchoRings';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';
import { fonts } from '../../ui/theme';
import { useVoice } from '../voice/VoiceStore';
import { usePlayer } from './players';

/** ⚠️ Guess: a short breath between lines read in your voice. */
export const VOICE_LINE_GAP_MS = 600;

/**
 * Prototype guided player: echo rings, a numbered list with the current line
 * in bold, and ابدأ / استمع / إيقاف. "استمع" reads the lines in your cloned
 * voice (F-20), one clip per line, cached after the first time.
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
  const voice = useVoice();
  const [preparing, setPreparing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const clipRef = useRef<ClipHandle | null>(null);
  useKeepAwakeWhile(p.playing, `player-${id}`);

  // Stopped, finished, or another session took over: silence the current clip.
  useEffect(() => {
    if (!p.listening) clipRef.current?.stop();
  }, [p.listening]);
  useEffect(() => () => clipRef.current?.stop(), []);

  const listen = async () => {
    setMsg(null);
    const pending = new Map<number, Promise<string>>();
    const get = (i: number) => {
      if (!pending.has(i)) pending.set(i, voice.clip(lines[i]));
      return pending.get(i)!;
    };
    try {
      await p.listen(async (i) => {
        setPreparing(true);
        let uri: string;
        try {
          uri = await get(i);
        } finally {
          setPreparing(false);
        }
        // Fetch the next line while this one plays.
        if (i + 1 < lines.length) get(i + 1).catch(() => undefined);
        const h = playClip(uri);
        clipRef.current = h;
        await h.done;
        if (clipRef.current === h) clipRef.current = null;
        if (i + 1 < lines.length) await new Promise((r) => setTimeout(r, VOICE_LINE_GAP_MS));
      });
    } catch {
      setMsg(ar.voice.listenFailed);
    }
  };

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
          <>
            <Button label={ar.common.start} kind="primary" onPress={p.start} />
            {voice.state === 'ready' ? <Button label={ar.voice.listen} onPress={() => void listen()} /> : null}
          </>
        )}
      </Row>
      {preparing ? (
        <T variant="why" muted accessibilityLiveRegion="polite">
          {ar.voice.preparing}
        </T>
      ) : null}
      <StatusMsg text={msg} />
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
