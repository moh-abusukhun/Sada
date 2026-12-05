import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { formatDayLong } from '../../domain/format';
import { Button } from '../../ui/Button';
import { List, ListItem, Row } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';
import { fonts } from '../../ui/theme';
import { useTodayStore } from '../today/TodayStore';

/** F-08 سجل الحدس: a hunch with confidence 50–100 %, resolved later as صدق / لم يصدق. */
export function HunchCard() {
  const { data, actions } = useTodayStore();
  const { colors, accent } = useTheme();
  const [draft, setDraft] = useState('');
  const [conf, setConf] = useState(70);
  if (!data) return null;
  const c = ar.day.hunch;

  return (
    <Card title={c.title} why={c.why}>
      <Field label={c.field} placeholder={c.fieldPh} value={draft} onChangeText={setDraft} />
      <View style={styles.conf}>
        <T variant="why" style={{ fontFamily: fonts.bodyMedium }}>
          {c.confidence(conf)}
        </T>
        {/* RTL: the slider grows from the right, like the prototype's range input in an RTL page. */}
        <Slider
          accessibilityLabel={c.confidenceLabel}
          minimumValue={50}
          maximumValue={100}
          step={10}
          value={conf}
          onValueChange={(v) => setConf(Math.round(v))}
          minimumTrackTintColor={accent}
          maximumTrackTintColor={colors.inputLine}
          thumbTintColor={accent}
          inverted
          style={styles.slider}
        />
      </View>
      <Row>
        <Button
          label={c.log}
          kind="primary"
          onPress={async () => {
            const t = draft.trim();
            if (!t) return;
            await actions.addHunch(t, conf);
            setDraft('');
          }}
        />
      </Row>
      {data.hunchesOpen.length ? (
        <List>
          {data.hunchesOpen.map((h) => (
            <ListItem key={h.id}>
              <View style={styles.grow}>
                <T variant="body">{h.text}</T>
                <T variant="why" muted>
                  {c.meta(h.confidence, formatDayLong(h.createdDate))}
                </T>
              </View>
              <Row>
                <Button
                  sm
                  label={c.hit}
                  accessibilityLabel={`${c.hit}: ${h.text}`}
                  onPress={() => actions.resolveHunch(h.id, 'hit')}
                />
                <Button
                  sm
                  label={c.miss}
                  accessibilityLabel={`${c.miss}: ${h.text}`}
                  onPress={() => actions.resolveHunch(h.id, 'miss')}
                />
              </Row>
            </ListItem>
          ))}
        </List>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  conf: { gap: 4 },
  slider: { width: '100%', height: 44 },
  grow: { flex: 1, minWidth: 0 },
});
