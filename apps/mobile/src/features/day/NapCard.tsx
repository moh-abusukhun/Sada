import { useState } from 'react';
import { ar } from '../../copy/ar';
import { NAP_MINUTES, napEndsAt, type NapMinutes } from '../../domain/nap';
import { mmss, MINUTE } from '../../domain/timer';
import { useCountdown } from '../../hooks/useCountdown';
import { beep } from '../../services/beep';
import { useKeepAwakeWhile } from '../../services/keepAwake';
import { Button } from '../../ui/Button';
import { Clock, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { Segmented } from '../../ui/Segmented';
import { useTodayStore } from '../today/TodayStore';

const OPTIONS = NAP_MINUTES.map((m) => ({ value: String(m) as `${NapMinutes}`, label: ar.common.minutes(m) }));

/**
 * F-07 غفوة الإبداع: a 3/5/8-minute nap timer with a beep, then "what surfaced?".
 * Phase 3 adds a notification so it also sounds with the screen locked.
 */
export function NapCard() {
  const { data, actions } = useTodayStore();
  const [minutes, setMinutes] = useState<NapMinutes>(5);
  const [msg, setMsg] = useState<string | null>(null);
  // A nap restored after a restart may be up to 8 minutes long.
  const [startedHere, setStartedHere] = useState(false);
  const endsAt = data?.day.napEndsAt ?? null;
  const left = useCountdown(endsAt, (startedHere ? minutes : 8) * MINUTE, () => {
    beep();
    setMsg(ar.day.nap.over);
    actions.patchDay({ napEndsAt: null }, { immediate: true });
  });
  const running = endsAt != null && left > 0;
  useKeepAwakeWhile(running, 'nap');
  if (!data) return null;
  const c = ar.day.nap;

  return (
    <Card title={c.title} why={c.why}>
      <Field
        label={c.question}
        value={data.day.napQuestion ?? ''}
        onChangeText={(v) => actions.patchDay({ napQuestion: v })}
      />
      {running ? (
        <>
          <Clock text={mmss(left)} label={c.title} />
          <Row>
            <Button
              label={ar.common.cancel}
              onPress={() => actions.patchDay({ napEndsAt: null }, { immediate: true })}
            />
          </Row>
        </>
      ) : (
        <>
          <Segmented
            label={c.length}
            options={OPTIONS}
            value={String(minutes) as `${NapMinutes}`}
            onChange={(v) => setMinutes(Number(v) as NapMinutes)}
          />
          <Row>
            <Button
              label={c.start}
              kind="primary"
              onPress={() => {
                setMsg(null);
                setStartedHere(true);
                actions.patchDay({ napEndsAt: napEndsAt(minutes, Date.now()) }, { immediate: true });
              }}
            />
          </Row>
        </>
      )}
      <StatusMsg text={msg} />
      <Field
        label={c.note}
        rows={2}
        value={data.day.napNote ?? ''}
        onChangeText={(v) => actions.patchDay({ napNote: v })}
      />
    </Card>
  );
}
