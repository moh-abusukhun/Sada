import { useEffect, useState } from 'react';
import { ar } from '../../copy/ar';
import { NAP_MINUTES, napEndsAt, type NapMinutes } from '../../domain/nap';
import { mmss, MINUTE } from '../../domain/timer';
import { useCountdown } from '../../hooks/useCountdown';
import { beep } from '../../services/beep';
import { useKeepAwakeWhile } from '../../services/keepAwake';
import { cancelTimerAlert, scheduleTimerAlert, setTimerOnScreen } from '../../services/timerAlerts';
import { Button } from '../../ui/Button';
import { Clock, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { Segmented } from '../../ui/Segmented';
import { useTodayStore } from '../today/TodayStore';

const OPTIONS = NAP_MINUTES.map((m) => ({ value: String(m) as `${NapMinutes}`, label: ar.common.minutes(m) }));

/**
 * F-07 غفوة الإبداع: a 3/5/8-minute nap timer with a beep, then "what surfaced?".
 * A local notification at the end reaches you with the screen locked (Phase 3;
 * default sound, so Silent mode or Focus can mute it).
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
  useEffect(() => {
    setTimerOnScreen('nap', running);
    return () => setTimerOnScreen('nap', false);
  }, [running]);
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
              onPress={() => {
                void cancelTimerAlert('nap');
                actions.patchDay({ napEndsAt: null }, { immediate: true });
              }}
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
                const ends = napEndsAt(minutes, Date.now());
                actions.patchDay({ napEndsAt: ends }, { immediate: true });
                void scheduleTimerAlert('nap', ends, { title: c.title, body: c.over, url: '/?phase=day' }).then(
                  (ok) => ok || setMsg(c.notifyOff),
                );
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
