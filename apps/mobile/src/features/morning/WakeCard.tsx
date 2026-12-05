import { ar } from '../../copy/ar';
import { Muted, Quote } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { useTodayStore } from '../today/TodayStore';

/** F-01 جواب الصباح: last night's question, then the first thought on waking. */
export function WakeCard() {
  const { data, actions } = useTodayStore();
  if (!data) return null;
  const c = ar.morning.wake;
  return (
    <Card title={c.title} why={c.why}>
      {data.previousQuestion ? <Quote text={data.previousQuestion.question} /> : <Muted>{c.noQuestion}</Muted>}
      <Field label={c.field} rows={3} value={data.day.wake ?? ''} onChangeText={(v) => actions.patchDay({ wake: v })} />
    </Card>
  );
}
