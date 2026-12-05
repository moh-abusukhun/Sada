import { ar } from '../../copy/ar';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { useTodayStore } from '../today/TodayStore';

/** F-14 سؤال قبل النوم: one question for the night; it appears tomorrow in جواب الصباح. */
export function QuestionCard() {
  const { data, actions } = useTodayStore();
  if (!data) return null;
  const c = ar.evening.question;
  return (
    <Card title={c.title} why={c.why}>
      <Field label={c.field} value={data.day.question ?? ''} onChangeText={(v) => actions.patchDay({ question: v })} />
    </Card>
  );
}
