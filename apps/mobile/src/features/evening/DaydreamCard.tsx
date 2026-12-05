import { useState } from 'react';
import { ar } from '../../copy/ar';
import { dreamTemplate, PACE } from '../../templates';
import { Button } from '../../ui/Button';
import { Chip, Row } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { Player } from '../today/Player';
import { useTodayStore } from '../today/TodayStore';

/** F-11 حلم اليقظة: describe the future you want; a six-line scene at 20 s per line. */
export function DaydreamCard() {
  const { data, actions } = useTodayStore();
  const [lines, setLines] = useState<string[]>([]);
  if (!data) return null;
  const c = ar.evening.dream;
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
          label={lines.length ? c.drawNew : c.draw}
          kind={lines.length ? 'default' : 'primary'}
          onPress={() => setLines(dreamTemplate(data.day))}
        />
        {data.day.dreamDone ? <Chip label={ar.common.doneToday} /> : null}
      </Row>
      <Player
        id="dream"
        lines={lines}
        paceMs={PACE.dream}
        onDone={() => actions.patchDay({ dreamDone: true }, { immediate: true })}
      />
    </Card>
  );
}
