import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { isBlank } from '../../domain/text';
import { Button } from '../../ui/Button';
import { Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { useTodayStore } from '../today/TodayStore';

/** F-02 خطة اليوم: wish, outcome, obstacle, then "if … then …", saved as a daily habit. */
export function PlanCard() {
  const { data, actions } = useTodayStore();
  const [msg, setMsg] = useState<string | null>(null);
  if (!data) return null;
  const c = ar.morning.plan;
  const d = data.day;

  const save = async () => {
    if (isBlank(d.cue) || isBlank(d.action)) {
      setMsg(c.needBoth);
      return;
    }
    await actions.addHabit(d.cue!, d.action!);
    setMsg(c.saved);
  };

  return (
    <Card title={c.title} why={c.why}>
      <Field label={c.wish} value={d.wish ?? ''} onChangeText={(v) => actions.patchDay({ wish: v })} />
      <Field label={c.outcome} value={d.outcome ?? ''} onChangeText={(v) => actions.patchDay({ outcome: v })} />
      <Field
        label={c.obstacle}
        placeholder={c.obstaclePh}
        value={d.obstacle ?? ''}
        onChangeText={(v) => actions.patchDay({ obstacle: v })}
      />
      <View style={styles.ifthen}>
        <View style={styles.half}>
          <Field
            label={c.cue}
            placeholder={c.cuePh}
            value={d.cue ?? ''}
            onChangeText={(v) => actions.patchDay({ cue: v })}
          />
        </View>
        <View style={styles.half}>
          <Field
            label={c.action}
            placeholder={c.actionPh}
            value={d.action ?? ''}
            onChangeText={(v) => actions.patchDay({ action: v })}
          />
        </View>
      </View>
      <Row>
        <Button label={c.save} kind="primary" onPress={save} />
      </Row>
      <StatusMsg text={msg} />
    </Card>
  );
}

const styles = StyleSheet.create({
  ifthen: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: { flexGrow: 1, flexBasis: 200 },
});
