import { useState } from 'react';
import { ar } from '../../copy/ar';
import { useRepositories } from '../../db/RepositoriesProvider';
import { buildContext, parseLines } from '../../domain/coachContext';
import { useCoach } from '../../providers/CoachProvider';
import { loadSnapshot } from '../../services/notebook';
import { Button } from '../../ui/Button';
import { Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { aiMessage } from '../coach/aiMessage';
import { useTodayStore } from '../today/TodayStore';

/** F-14 سؤال قبل النوم: one question for the night; it appears tomorrow in جواب الصباح. */
export function QuestionCard() {
  const { data, actions } = useTodayStore();
  const repos = useRepositories();
  const { client } = useCoach();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!data) return null;
  const c = ar.evening.question;

  // PROTOTYPE `aiQuestion`: built from the latest day you wrote in.
  const suggest = async () => {
    if (!client || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      await actions.flush();
      const context = buildContext(await loadSnapshot(repos), 1) || undefined;
      const q = (parseLines(await client.generate({ kind: 'bedtime_question', context }))[0] ?? '').trim();
      if (q) {
        actions.patchDay({ question: q }, { immediate: true });
        setMsg(ar.ai.questionDone);
      } else setMsg(ar.ai.questionNone);
    } catch (e) {
      setMsg(aiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title={c.title} why={c.why}>
      <Field label={c.field} value={data.day.question ?? ''} onChangeText={(v) => actions.patchDay({ question: v })} />
      {client ? (
        <Row>
          <Button label={busy ? ar.ai.wait : ar.ai.question} disabled={busy} onPress={suggest} />
        </Row>
      ) : null}
      <StatusMsg text={msg} />
    </Card>
  );
}
