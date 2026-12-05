import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { habitMeterPercent } from '../../domain/habit';
import { EX_HABITS } from '../../templates';
import { Button } from '../../ui/Button';
import { Chip, ChipButton, List, ListItem, Meter, Muted, Row } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { T } from '../../ui/Text';
import { fonts } from '../../ui/theme';
import { useTodayStore } from '../today/TodayStore';

/** F-05 أدلة اليوم: count today's evidence per if–then habit; progress towards ~66 days. */
export function EvidenceCard() {
  const { data, actions } = useTodayStore();
  const [deleting, setDeleting] = useState<string | null>(null);
  if (!data) return null;
  const c = ar.day.evidence;

  return (
    <Card title={c.title} why={c.why}>
      {data.habits.length ? (
        <List>
          {data.habits.map((h) => {
            const label = c.habit(h.cue, h.action);
            return (
              <ListItem key={h.id}>
                <View style={styles.grow}>
                  <T variant="body">{label}</T>
                  <T variant="why" muted>
                    {c.progress(h.days)}
                  </T>
                  <Meter percent={habitMeterPercent(h.days)} />
                  {deleting === h.id ? (
                    <Row style={styles.confirm}>
                      <Button
                        sm
                        kind="danger"
                        label={ar.common.confirmDelete}
                        onPress={async () => {
                          setDeleting(null);
                          await actions.deleteHabit(h.id);
                        }}
                      />
                      <Button sm label={ar.common.undo} onPress={() => setDeleting(null)} />
                    </Row>
                  ) : null}
                </View>
                <Row style={styles.controls}>
                  <Button
                    sm
                    label={c.minus}
                    accessibilityLabel={`${c.minusLabel}: ${label}`}
                    disabled={h.today <= 0}
                    onPress={() => actions.addEvidence(h.id, -1)}
                  />
                  <T variant="pageTitle" style={styles.count} accessibilityLabel={`${h.today}`}>
                    {String(h.today)}
                  </T>
                  <Button
                    sm
                    kind="primary"
                    label={c.did}
                    accessibilityLabel={`${c.did}: ${label}`}
                    onPress={() => actions.addEvidence(h.id, 1)}
                  />
                  {deleting !== h.id ? (
                    <Button
                      sm
                      kind="danger"
                      label={ar.common.del}
                      accessibilityLabel={`${ar.common.del}: ${label}`}
                      onPress={() => setDeleting(h.id)}
                    />
                  ) : null}
                </Row>
              </ListItem>
            );
          })}
        </List>
      ) : (
        <>
          <Muted>{c.empty}</Muted>
          <Row>
            <Chip label={ar.common.examples} />
            {EX_HABITS.map(([cue, action]) => (
              <ChipButton key={cue} label={c.habit(cue, action)} onPress={() => actions.addHabit(cue, action)} />
            ))}
          </Row>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  confirm: { marginTop: 8 },
  controls: { flexWrap: 'nowrap', alignSelf: 'center', maxWidth: '50%', justifyContent: 'flex-end' },
  count: {
    fontFamily: fonts.display,
    fontSize: 22,
    lineHeight: 28,
    minWidth: 26,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
