import { useState } from 'react';
import { ar } from '../../copy/ar';
import { Button } from '../../ui/Button';
import { List, ListItem, Row } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { T } from '../../ui/Text';
import { useTodayStore } from '../today/TodayStore';

/** F-09 التقاط سريع: one field, and today's captures. */
export function CaptureCard() {
  const { data, actions } = useTodayStore();
  const [draft, setDraft] = useState('');
  if (!data) return null;
  const c = ar.day.capture;
  return (
    <Card title={c.title}>
      <Field label={c.field} value={draft} onChangeText={setDraft} />
      <Row>
        <Button
          label={c.add}
          kind="primary"
          onPress={async () => {
            const t = draft.trim();
            if (!t) return;
            await actions.addCapture(t);
            setDraft('');
          }}
        />
      </Row>
      {data.captures.length ? (
        <List>
          {data.captures.map((x) => (
            <ListItem key={x.id}>
              <T variant="body" style={{ flex: 1 }}>
                {x.text}
              </T>
            </ListItem>
          ))}
        </List>
      ) : null}
    </Card>
  );
}
