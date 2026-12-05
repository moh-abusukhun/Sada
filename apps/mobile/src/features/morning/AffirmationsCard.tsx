import { useState } from 'react';
import { ar } from '../../copy/ar';
import { parseLines } from '../../domain/coachContext';
import { useCoach } from '../../providers/CoachProvider';
import { EX_AFF, PACE } from '../../templates';
import { aiMessage } from '../coach/aiMessage';
import { Button } from '../../ui/Button';
import { Chip, ChipButton, List, ListItem, Muted, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { T } from '../../ui/Text';
import { fonts } from '../../ui/theme';
import { useHidden } from '../hidden/HiddenMessages';
import { SwitchRow } from '../settings/SwitchRow';
import { useVoice } from '../voice/VoiceStore';
import { Player } from '../today/Player';
import { useTodayStore } from '../today/TodayStore';

/**
 * F-04 توكيدات اليوم: your own affirmations, examples, and a repeat session at
 * 6 s per line. The hidden-messages switches and counters (F-21, F-22 with your voice) sit at the end.
 */
export function AffirmationsCard() {
  const { data, actions } = useTodayStore();
  const { client } = useCoach();
  const hidden = useHidden();
  const voice = useVoice();
  const [draft, setDraft] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data) return null;
  const c = ar.morning.aff;
  const items = data.affirmations;

  // PROTOTYPE `aiAffirm`
  const suggest = async () => {
    if (!client || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const t = await client.generate({
        kind: 'affirmations',
        wish: data.day.wish || undefined,
        obstacle: data.day.obstacle || undefined,
      });
      const s = parseLines(t).slice(0, 3);
      setSuggestions(s);
      if (!s.length) setMsg(ar.ai.affirmNone);
    } catch (e) {
      setMsg(aiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const add = async (text: string) => {
    const t = text.trim();
    if (!t) return;
    await actions.addAffirmation(t);
  };

  return (
    <Card title={c.title} why={c.why}>
      {items.length ? (
        <List>
          {items.map((a) => (
            <ListItem key={a.id}>
              <T variant="body" style={{ flex: 1 }}>
                {a.text}
              </T>
              <Button
                sm
                kind="danger"
                label={ar.common.del}
                accessibilityLabel={`${ar.common.del}: ${a.text}`}
                onPress={() => actions.deleteAffirmation(a.id)}
              />
            </ListItem>
          ))}
        </List>
      ) : (
        <Muted>{c.empty}</Muted>
      )}
      <Field label={c.field} placeholder={c.fieldPh} value={draft} onChangeText={setDraft} />
      <Row>
        <Button
          label={ar.common.add}
          kind="primary"
          onPress={async () => {
            await add(draft);
            setDraft('');
          }}
        />
        {client ? <Button label={busy ? ar.ai.wait : ar.ai.affirm} disabled={busy} onPress={suggest} /> : null}
      </Row>
      <Row>
        <Chip label={suggestions.length ? ar.ai.suggestions : ar.common.examples} />
        {(suggestions.length ? suggestions : EX_AFF).map((t) => (
          <ChipButton
            key={t}
            label={t}
            onPress={async () => {
              await add(t);
              setSuggestions((s) => s.filter((x) => x !== t));
            }}
          />
        ))}
      </Row>
      <StatusMsg text={msg} />
      {items.length ? (
        <>
          <T variant="why" muted>
            {c.sessionWhy}
          </T>
          <Player
            id="aff"
            lines={items.map((a) => a.text)}
            paceMs={PACE.aff}
            onDone={() => actions.patchDay({ affDone: true }, { immediate: true })}
          />
          {data.day.affDone ? <Chip label={c.done} /> : null}
        </>
      ) : null}
      <SwitchRow label={ar.hidden.toggle} value={hidden.on} onChange={(v) => void hidden.setOn(v)} />
      {hidden.on ? (
        <T variant="why" muted>
          {ar.hidden.countBefore}
          <T variant="why" style={{ fontFamily: fonts.bodySemiBold }}>
            {String(hidden.sessionCount)}
          </T>
          {ar.hidden.countAfter} {ar.hidden.today(hidden.todayCount)} {ar.hidden.experiment}
        </T>
      ) : null}
      {voice.state === 'ready' ? (
        <>
          <SwitchRow
            label={ar.hidden.audioToggle}
            value={hidden.audioOn}
            onChange={(v) => void hidden.setAudioOn(v)}
          />
          {hidden.audioOn ? (
            <T variant="why" muted>
              {ar.hidden.audioWhy(hidden.audioToday)} {ar.hidden.experiment}
            </T>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}
