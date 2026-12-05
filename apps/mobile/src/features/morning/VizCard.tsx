import { useState } from 'react';
import { ar } from '../../copy/ar';
import { PACE, vizTemplate } from '../../templates';
import { Button } from '../../ui/Button';
import { Chip, Row } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Player } from '../today/Player';
import { useTodayStore } from '../today/TodayStore';

/** F-03 تخيّل الخطوات: six lines from the morning plan, one every 9 s. */
export function VizCard() {
  const { data, actions } = useTodayStore();
  const [lines, setLines] = useState<string[]>([]);
  if (!data) return null;
  const c = ar.morning.viz;
  return (
    <Card title={c.title} why={c.why}>
      <Row>
        <Button
          label={lines.length ? c.prepareNew : c.prepare}
          kind={lines.length ? 'default' : 'primary'}
          onPress={() => setLines(vizTemplate(data.day))}
        />
        {data.day.vizDone ? <Chip label={ar.common.doneToday} /> : null}
      </Row>
      <Player
        id="viz"
        lines={lines}
        paceMs={PACE.viz}
        onDone={() => actions.patchDay({ vizDone: true }, { immediate: true })}
      />
    </Card>
  );
}
