import { useState } from 'react';
import { ar } from '../../copy/ar';
import { CoachError } from '../../providers/coach';
import { DEFAULT_PROXY_URL, normaliseUrl, useCoach } from '../../providers/CoachProvider';
import { Button } from '../../ui/Button';
import { Muted, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { aiMessage } from '../coach/aiMessage';

/** Connects this phone to your Sada proxy with the invite code (ARCHITECTURE §8). */
export function CoachCard() {
  const coach = useCoach();
  const c = ar.coach.settings;
  const [url, setUrl] = useState(coach.url ?? DEFAULT_PROXY_URL);
  const [invite, setInvite] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (coach.status === 'loading') return null;

  const connect = async () => {
    setMsg(null);
    if (!normaliseUrl(url)) {
      setMsg(c.badUrl);
      return;
    }
    setBusy(true);
    try {
      await coach.connect(url, invite);
      setInvite('');
    } catch (e) {
      setMsg(e instanceof CoachError && e.code === 'unauthorized' ? c.wrongInvite : aiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title={c.title} why={c.why}>
      {coach.status === 'ready' ? (
        <>
          <Muted>{c.connected}</Muted>
          <Row>
            <Button label={c.disconnect} onPress={() => coach.disconnect()} />
          </Row>
        </>
      ) : (
        <>
          <Field
            label={c.url}
            placeholder={c.urlPh}
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />
          <Field
            label={c.invite}
            value={invite}
            onChangeText={setInvite}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry
          />
          <Row>
            <Button
              label={busy ? ar.ai.wait : c.connect}
              kind="primary"
              disabled={busy || !invite.trim()}
              onPress={connect}
            />
          </Row>
        </>
      )}
      <StatusMsg text={msg} />
    </Card>
  );
}
