import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ar } from '../../copy/ar';
import { playClip, type ClipHandle } from '../../services/clipPlayer';
import { Button } from '../../ui/Button';
import { Muted, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { T } from '../../ui/Text';
import { aiMessage } from '../coach/aiMessage';
import { useVoice } from '../voice/VoiceStore';

/** Settings → صوتك (F-20): status, a test line, and "احذف صوتي". */
export function VoiceCard() {
  const voice = useVoice();
  const c = ar.voice;
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const clipRef = useRef<ClipHandle | null>(null);
  useEffect(() => () => clipRef.current?.stop(), []);

  const test = async () => {
    setMsg(null);
    setTesting(true);
    try {
      clipRef.current?.stop();
      const h = playClip(await voice.clip(c.testLine));
      clipRef.current = h;
      await h.done;
    } catch {
      setMsg(c.listenFailed);
    } finally {
      setTesting(false);
    }
  };

  const remove = async () => {
    setMsg(null);
    setBusy(true);
    clipRef.current?.stop();
    try {
      await voice.remove();
      setConfirming(false);
      setMsg(c.deleted);
    } catch (e) {
      setMsg(aiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  let body;
  switch (voice.state) {
    case 'loading':
      body = <Muted>{c.checking}</Muted>;
      break;
    case 'unset':
      body = <Muted>{c.unset}</Muted>;
      break;
    case 'off':
      body = <Muted>{c.off}</Muted>;
      break;
    case 'error':
      body = (
        <>
          <Muted>{c.error}</Muted>
          <Row>
            <Button label={c.retry} onPress={() => void voice.refresh()} />
          </Row>
        </>
      );
      break;
    case 'none':
      body = (
        <>
          <Muted>{c.none}</Muted>
          <Row>
            <Button label={c.create} kind="primary" onPress={() => router.push('/settings/voice')} />
          </Row>
        </>
      );
      break;
    case 'ready':
      body = (
        <>
          <Muted>{voice.offline ? c.offlineReady : c.ready(voice.provider ? c.providers[voice.provider] : '')}</Muted>
          <Row>
            <Button label={c.test} disabled={testing || busy} onPress={() => void test()} />
            {!voice.offline && !confirming ? (
              <Button label={c.delete} kind="danger" onPress={() => setConfirming(true)} />
            ) : null}
          </Row>
          {confirming ? (
            <>
              <T variant="why">{c.deleteWhy}</T>
              <Row>
                <Button label={c.deleteConfirm} kind="danger" disabled={busy} onPress={() => void remove()} />
                <Button label={ar.common.cancel} onPress={() => setConfirming(false)} />
              </Row>
            </>
          ) : null}
        </>
      );
      break;
  }

  return (
    <Card title={c.title} why={c.why}>
      {body}
      <StatusMsg text={msg} />
    </Card>
  );
}
