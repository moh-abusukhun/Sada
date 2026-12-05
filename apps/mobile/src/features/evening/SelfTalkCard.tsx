import { ar } from '../../copy/ar';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { useTodayStore } from '../today/TodayStore';

/** F-12 كلمة لنفسك بالاسم: your name, then a note addressed to yourself by it. */
export function SelfTalkCard() {
  const { data, actions } = useTodayStore();
  if (!data) return null;
  const c = ar.evening.selfTalk;
  return (
    <Card title={c.title} why={c.why}>
      <Field label={c.name} value={data.name} onChangeText={actions.setName} />
      <Field
        label={c.label(data.name)}
        placeholder={c.ph}
        rows={2}
        value={data.day.selfTalk ?? ''}
        onChangeText={(v) => actions.patchDay({ selfTalk: v })}
      />
    </Card>
  );
}
