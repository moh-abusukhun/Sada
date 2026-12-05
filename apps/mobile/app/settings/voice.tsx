import { MAX_VOICE_BYTES, MAX_VOICE_FILES } from '@sada/shared';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ar } from '../../src/copy/ar';
import { mmss } from '../../src/domain/timer';
import { aiMessage } from '../../src/features/coach/aiMessage';
import { SwitchRow } from '../../src/features/settings/SwitchRow';
import { useVoice } from '../../src/features/voice/VoiceStore';
import { playClip, type ClipHandle } from '../../src/services/clipPlayer';
import {
  discardRecording,
  pickRecordings,
  recordingBlob,
  recordingSize,
  useVoiceRecorder,
  type Recording,
} from '../../src/services/recordings';
import { Button } from '../../src/ui/Button';
import { List, ListItem, Muted, Row, StatusMsg } from '../../src/ui/bits';
import { Card } from '../../src/ui/Card';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';
import { useTheme } from '../../src/ui/ThemeContext';
import { maxContentWidth, minTouch, space } from '../../src/ui/theme';

/** ⚠️ Guess: one recording is capped at three minutes. */
const MAX_RECORDING_MS = 3 * 60_000;

/**
 * F-20 voice set-up: explanation, record or import recordings, the "هذا صوتي
 * أنا" consent (cloning cannot start without it), then a test line to approve.
 */
export default function VoiceSetupScreen() {
  const { colors, accentText } = useTheme();
  const voice = useVoice();
  const c = ar.voice.onboarding;
  const rec = useVoiceRecorder();
  const [files, setFiles] = useState<Recording[]>([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const clipRef = useRef<ClipHandle | null>(null);
  const filesRef = useRef(files);
  useEffect(() => {
    filesRef.current = files;
  });
  // Recordings never outlive this screen (ARCHITECTURE §4).
  useEffect(
    () => () => {
      clipRef.current?.stop();
      filesRef.current.forEach((f) => discardRecording(f.uri));
    },
    [],
  );

  const add = (more: Recording[]) => {
    const next = [...files, ...more];
    if (next.length > MAX_VOICE_FILES) {
      more.forEach((f) => discardRecording(f.uri));
      return setMsg(c.tooMany);
    }
    if (next.reduce((n, f) => n + f.size, 0) > MAX_VOICE_BYTES) {
      more.forEach((f) => discardRecording(f.uri));
      return setMsg(c.tooBig);
    }
    setMsg(null);
    setFiles(next);
  };

  const stopRecording = async () => {
    const uri = await rec.stop();
    if (uri) add([{ uri, name: c.recordingName(files.length + 1), size: recordingSize(uri) }]);
  };

  const record = async () => {
    setMsg(null);
    if (rec.recording) return stopRecording();
    if (!(await rec.start().catch(() => false))) setMsg(c.micDenied);
  };

  useEffect(() => {
    if (!rec.recording || rec.durationMs < MAX_RECORDING_MS) return;
    const id = setTimeout(() => void stopRecording(), 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the time matters here
  }, [rec.recording, rec.durationMs]);

  const pick = async () => {
    setMsg(null);
    try {
      add(await pickRecordings());
    } catch {
      setMsg(ar.voice.error);
    }
  };

  const create = async () => {
    if (!consent) return setMsg(c.needConsent);
    setBusy(true);
    setMsg(null);
    try {
      await voice.create(files.map(recordingBlob));
      files.forEach((f) => discardRecording(f.uri));
      setFiles([]);
      setMade(true);
    } catch (e) {
      setMsg(aiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const test = async () => {
    setMsg(null);
    try {
      clipRef.current?.stop();
      const h = playClip(await voice.clip(ar.voice.testLine));
      clipRef.current = h;
      await h.done;
    } catch {
      setMsg(ar.voice.listenFailed);
    }
  };

  const redo = async () => {
    setBusy(true);
    try {
      await voice.remove();
      setMade(false);
      setConsent(false);
    } catch (e) {
      setMsg(aiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const back = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.flex, { backgroundColor: colors.bg }]}>
      <View style={styles.bar}>
        <Pressable accessibilityRole="button" onPress={back} style={styles.back}>
          <T variant="body" style={{ color: accentText }}>
            {ar.settings.back}
          </T>
        </Pressable>
      </View>
      <Screen>
        <T variant="pageTitle" accessibilityRole="header">
          {c.title}
        </T>
        {made ? (
          <Card title={ar.voice.title} why={c.made}>
            <Row>
              <Button label={ar.voice.test} onPress={() => void test()} />
            </Row>
            <Row>
              <Button label={c.approve} kind="primary" onPress={back} />
              <Button label={c.redo} kind="danger" disabled={busy} onPress={() => void redo()} />
            </Row>
            <StatusMsg text={msg} />
          </Card>
        ) : (
          <Card title={ar.voice.title} why={c.intro}>
            <Muted>{c.privacy}</Muted>
            <T variant="why">{c.readThis}</T>
            {files.length ? (
              <List>
                {files.map((f) => (
                  <ListItem key={f.uri}>
                    <T variant="body" style={styles.grow}>
                      {f.name}
                    </T>
                    <Button
                      sm
                      kind="danger"
                      label={c.remove}
                      accessibilityLabel={`${c.remove}: ${f.name}`}
                      onPress={() => {
                        discardRecording(f.uri);
                        setFiles((all) => all.filter((x) => x.uri !== f.uri));
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            ) : null}
            <Muted>{c.count(files.length)}</Muted>
            <Row>
              <Button
                label={rec.recording ? c.stop : c.record}
                kind={rec.recording ? 'danger' : 'default'}
                disabled={busy}
                onPress={() => void record()}
              />
              <Button label={c.import} disabled={busy || rec.recording} onPress={() => void pick()} />
            </Row>
            {rec.recording ? (
              <T variant="why" accessibilityLiveRegion="polite">
                {c.recording(mmss(rec.durationMs))}
              </T>
            ) : null}
            <SwitchRow label={c.consent} value={consent} onChange={setConsent} />
            <Row>
              <Button
                label={busy ? c.creating : ar.voice.create}
                kind="primary"
                disabled={busy || rec.recording || !files.length || !consent}
                onPress={() => void create()}
              />
            </Row>
            <StatusMsg text={msg} />
          </Card>
        )}
      </Screen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flex: 1 },
  bar: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: space.page, paddingTop: 8 },
  back: { minHeight: minTouch, justifyContent: 'center', alignSelf: 'flex-start' },
});
