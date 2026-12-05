import { useState } from 'react';
import { ar } from '../../copy/ar';
import { parseLines } from '../../domain/coachContext';
import { isBlank } from '../../domain/text';
import { useCoach } from '../../providers/CoachProvider';
import { PACE, vizTemplate } from '../../templates';
import { aiMessage } from '../coach/aiMessage';
import { Button } from '../../ui/Button';
import { Chip, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Player } from '../today/Player';
import { useTodayStore } from '../today/TodayStore';

/**
 * F-03 تخيّل الخطوات: six lines from the morning plan, one every 9 s. With the
 * coach connected Claude writes them; otherwise (or on failure) the template.
 */
export function VizCard() {
  const { data, actions } = useTodayStore();
  const { client } = useCoach();
  const [lines, setLines] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data) return null;
  const c = ar.morning.viz;
  const d = data.day;

  // PROTOTYPE `makeViz`
  const prepare = async () => {
    setMsg(null);
    if (!client) {
      setLines(vizTemplate(d));
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const t = await client.generate({
        kind: 'viz_script',
        task: d.wish || undefined,
        obstacle: d.obstacle || undefined,
        plan: isBlank(d.cue) ? undefined : `إذا ${d.cue} فسوف ${d.action ?? ''}`,
      });
      const L = parseLines(t);
      setLines(L.length >= 3 ? L : vizTemplate(d));
    } catch (e) {
      setLines(vizTemplate(d));
      setMsg(aiMessage(e) + ar.coach.usedTemplate);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card title={c.title} why={c.why}>
      <Row>
        <Button
          label={busy ? ar.ai.wait : lines.length ? c.prepareNew : c.prepare}
          kind={lines.length ? 'default' : 'primary'}
          disabled={busy}
          onPress={prepare}
        />
        {data.day.vizDone ? <Chip label={ar.common.doneToday} /> : null}
      </Row>
      <Player
        id="viz"
        lines={lines}
        paceMs={PACE.viz}
        onDone={() => actions.patchDay({ vizDone: true }, { immediate: true })}
      />
      <StatusMsg text={msg} />
    </Card>
  );
}
