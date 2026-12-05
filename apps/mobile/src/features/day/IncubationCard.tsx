import { useEffect, useState } from 'react';
import { ar } from '../../copy/ar';
import {
  BREAK_MS,
  incubationNext,
  IncubationError,
  PREP_MS,
  type IncubEvent,
  type IncubState,
} from '../../domain/incubation';
import { mmss } from '../../domain/timer';
import { useCountdown } from '../../hooks/useCountdown';
import { beep } from '../../services/beep';
import { cancelTimerAlert, scheduleTimerAlert, setTimerOnScreen } from '../../services/timerAlerts';
import { Button } from '../../ui/Button';
import { Clock, Quote, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { T } from '../../ui/Text';
import { useTodayStore } from '../today/TodayStore';

/**
 * F-06 اشحن ثم اترك: prepare for 10 minutes, step away for 10, come back.
 * The stage and its end time are saved, so the timer survives a restart.
 */
export function IncubationCard() {
  const { data, actions } = useTodayStore();
  const [msg, setMsg] = useState<string | null>(null);
  const d = data?.day;
  const stage = d?.incubStage === 'done' ? 'idle' : (d?.incubStage ?? 'idle');
  const total = stage === 'break' ? BREAK_MS : PREP_MS;
  const left = useCountdown(stage === 'prep' || stage === 'break' ? (d?.incubStageEndsAt ?? null) : null, total, beep);
  const timing = (stage === 'prep' || stage === 'break') && left > 0;
  useEffect(() => {
    setTimerOnScreen('incubation', timing);
    return () => setTimerOnScreen('incubation', false);
  }, [timing]);
  if (!data || !d) return null;
  const c = ar.day.incub;

  const go = (event: IncubEvent) => {
    const state: IncubState = {
      stage: d.incubStage,
      problem: d.incubProblem,
      prep: d.incubPrep,
      back: d.incubBack,
      endsAt: d.incubStageEndsAt,
    };
    try {
      const next = incubationNext(state, event, Date.now());
      setMsg(null);
      // Called back even if the app is closed (ARCHITECTURE §5).
      if ((next.stage === 'prep' || next.stage === 'break') && next.endsAt) {
        void scheduleTimerAlert('incubation', next.endsAt, {
          title: c.title,
          body: next.stage === 'prep' ? c.prepOver : c.breakOver,
          url: '/?phase=day',
        });
      } else void cancelTimerAlert('incubation');
      actions.patchDay(
        {
          incubStage: next.stage,
          incubProblem: next.problem,
          incubPrep: next.prep,
          incubBack: next.back,
          incubStageEndsAt: next.endsAt,
        },
        { immediate: true },
      );
    } catch (e) {
      if (e instanceof IncubationError && e.code === 'no_problem') setMsg(c.needProblem);
      else throw e;
    }
  };

  let body;
  if (stage === 'prep') {
    body = (
      <>
        {left > 0 ? <Clock text={mmss(left)} label={c.title} /> : <StatusMsg text={c.prepOver} />}
        <Field
          label={c.prepField}
          rows={4}
          value={d.incubPrep ?? ''}
          onChangeText={(v) => actions.patchDay({ incubPrep: v })}
        />
        <Row>
          <Button label={c.leave} kind="primary" onPress={() => go({ type: 'leave' })} />
        </Row>
      </>
    );
  } else if (stage === 'break') {
    body = (
      <>
        {left > 0 ? <Clock text={mmss(left)} label={c.title} /> : <StatusMsg text={c.breakOver} />}
        <T variant="body">{c.breakText}</T>
        <Row>
          <Button label={c.back} kind="primary" onPress={() => go({ type: 'return' })} />
        </Row>
      </>
    );
  } else if (stage === 'back') {
    body = (
      <>
        <Quote text={d.incubProblem ?? ''} />
        <Field
          label={c.backField}
          rows={3}
          value={d.incubBack ?? ''}
          onChangeText={(v) => actions.patchDay({ incubBack: v })}
        />
        <Row>
          <Button label={c.newProblem} onPress={() => go({ type: 'reset' })} />
        </Row>
      </>
    );
  } else {
    body = (
      <>
        <Field
          label={c.problem}
          value={d.incubProblem ?? ''}
          onChangeText={(v) => actions.patchDay({ incubProblem: v })}
        />
        <Row>
          <Button label={c.start} kind="primary" onPress={() => go({ type: 'start' })} />
        </Row>
        <StatusMsg text={msg} />
      </>
    );
  }

  return (
    <Card title={c.title} why={c.why}>
      {body}
    </Card>
  );
}
