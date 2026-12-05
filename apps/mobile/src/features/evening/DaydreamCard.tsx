import { useState } from 'react';
import { ar } from '../../copy/ar';
import { parseLines } from '../../domain/coachContext';
import { useCoach } from '../../providers/CoachProvider';
import { dreamTemplate, PACE } from '../../templates';
import { aiMessage } from '../coach/aiMessage';
import { Button } from '../../ui/Button';
import { Chip, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { Player } from '../today/Player';
import { useTodayStore } from '../today/TodayStore';

/** F-11 حلم اليقظة: describe the future you want; a six-line scene at 20 s per line. */
export function DaydreamCard() {
  const { data, actions } = useTodayStore();
  const { client } = useCoach();
  const [lines, setLines] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data) return null;
  const c = ar.evening.dream;
  const d = data.day;

  // PROTOTYPE `makeDream`
  const draw = async () => {
    setMsg(null);
    if (!client) {
      setLines(dreamTemplate(d));
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const t = await client.generate({ kind: 'daydream', wish: d.dream || d.wish || undefined });
      const L = parseLines(t);
      setLines(L.length >= 3 ? L : dreamTemplate(d));
    } catch (e) {
      setLines(dreamTemplate(d));
      setMsg(aiMessage(e) + ar.coach.usedTemplate);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title={c.title} why={c.why}>
      <Field
        label={c.field}
        placeholder={c.fieldPh}
        rows={2}
        value={data.day.dream ?? ''}
        onChangeText={(v) => actions.patchDay({ dream: v })}
      />
      <Row>
        <Button
          label={busy ? ar.ai.wait : lines.length ? c.drawNew : c.draw}
          kind={lines.length ? 'default' : 'primary'}
          disabled={busy}
          onPress={draw}
        />
        {data.day.dreamDone ? <Chip label={ar.common.doneToday} /> : null}
      </Row>
      <Player
        id="dream"
        lines={lines}
        paceMs={PACE.dream}
        onDone={() => actions.patchDay({ dreamDone: true }, { immediate: true })}
      />
      <StatusMsg text={msg} />
    </Card>
  );
}
