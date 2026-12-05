import { useRef, useState } from 'react';
import type { TextInputInstance } from 'react-native';
import { ar } from '../../copy/ar';
import { wordCount } from '../../domain/text';
import { mmss, MINUTE } from '../../domain/timer';
import { useCountdown } from '../../hooks/useCountdown';
import { beep } from '../../services/beep';
import { Button } from '../../ui/Button';
import { Chip, Clock, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { Segmented } from '../../ui/Segmented';
import { useTodayStore } from '../today/TodayStore';

const LENGTHS = [5, 10, 15] as const;
const OPTIONS = LENGTHS.map((m) => ({ value: String(m), label: ar.common.minutes(m) }));

/** F-10 كتابة حرة: a 5/10/15-minute timer and a page with a live word count. */
export function FreewriteCard() {
  const { data, actions } = useTodayStore();
  const [minutes, setMinutes] = useState(10);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const input = useRef<TextInputInstance>(null);
  const left = useCountdown(endsAt, minutes * MINUTE, () => {
    beep();
    setEndsAt(null);
    setMsg(ar.evening.freewrite.over);
  });
  if (!data) return null;
  const c = ar.evening.freewrite;
  const running = endsAt != null && left > 0;

  return (
    <Card title={c.title} why={c.why}>
      {running ? (
        <>
          <Clock text={mmss(left)} label={c.title} />
          <Row>
            <Button label={c.stop} onPress={() => setEndsAt(null)} />
          </Row>
        </>
      ) : (
        <>
          <Segmented
            label={c.length}
            options={OPTIONS}
            value={String(minutes)}
            onChange={(v) => setMinutes(Number(v))}
          />
          <Row>
            <Button
              label={c.start}
              kind="primary"
              onPress={() => {
                setMsg(null);
                setEndsAt(Date.now() + minutes * MINUTE);
                input.current?.focus();
              }}
            />
          </Row>
        </>
      )}
      <StatusMsg text={msg} />
      <Field
        ref={input}
        label={c.field}
        rows={8}
        value={data.day.writing ?? ''}
        onChangeText={(v) => actions.patchDay({ writing: v })}
      />
      <Chip label={c.words(wordCount(data.day.writing))} />
    </Card>
  );
}
