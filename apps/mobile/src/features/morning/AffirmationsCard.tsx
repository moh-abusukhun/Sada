import { useState } from 'react';
import { ar } from '../../copy/ar';
import { EX_AFF, PACE } from '../../templates';
import { Button } from '../../ui/Button';
import { Chip, ChipButton, List, ListItem, Muted, Row } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { T } from '../../ui/Text';
import { Player } from '../today/Player';
import { useTodayStore } from '../today/TodayStore';

/**
 * F-04 توكيدات اليوم: your own affirmations, examples, and a repeat session at
 * 6 s per line. The hidden-messages switch (F-21) arrives in Phase 5.
 */
export function AffirmationsCard() {
  const { data, actions } = useTodayStore();
  const [draft, setDraft] = useState('');
  if (!data) return null;
  const c = ar.morning.aff;
  const items = data.affirmations;

  const add = async (text: string) => {
    const t = text.trim();
    if (!t) return;
    await actions.addAffirmation(t);
  };

  return (
    <Card title={c.title} why={c.why}>
      {items.length ? (
        <List>
          {items.map((a) => (
            <ListItem key={a.id}>
              <T variant="body" style={{ flex: 1 }}>
                {a.text}
              </T>
              <Button
                sm
                kind="danger"
                label={ar.common.del}
                accessibilityLabel={`${ar.common.del}: ${a.text}`}
                onPress={() => actions.deleteAffirmation(a.id)}
              />
            </ListItem>
          ))}
        </List>
      ) : (
        <Muted>{c.empty}</Muted>
      )}
      <Field label={c.field} placeholder={c.fieldPh} value={draft} onChangeText={setDraft} />
      <Row>
        <Button
          label={ar.common.add}
          kind="primary"
          onPress={async () => {
            await add(draft);
            setDraft('');
          }}
        />
      </Row>
      <Row>
        <Chip label={ar.common.examples} />
        {EX_AFF.map((t) => (
          <ChipButton key={t} label={t} onPress={() => add(t)} />
        ))}
      </Row>
      {items.length ? (
        <>
          <T variant="why" muted>
            {c.sessionWhy}
          </T>
          <Player
            id="aff"
            lines={items.map((a) => a.text)}
            paceMs={PACE.aff}
            onDone={() => actions.patchDay({ affDone: true }, { immediate: true })}
          />
          {data.day.affDone ? <Chip label={c.done} /> : null}
        </>
      ) : null}
    </Card>
  );
}
