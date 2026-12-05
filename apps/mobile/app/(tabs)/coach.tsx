import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ar } from '../../src/copy/ar';
import { useChat } from '../../src/features/coach/ChatStore';
import { SwitchRow } from '../../src/features/settings/SwitchRow';
import { useAccentPhase } from '../../src/hooks/useAccentPhase';
import { useToday } from '../../src/hooks/useToday';
import { useCoach } from '../../src/providers/CoachProvider';
import { Button } from '../../src/ui/Button';
import { ChipButton, Muted, Row, StatusMsg } from '../../src/ui/bits';
import { Card } from '../../src/ui/Card';
import { Field } from '../../src/ui/Field';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';
import { useTheme } from '../../src/ui/ThemeContext';

/** المدرّب (F-16): a short chat with Claude through the Sada proxy. */
export default function CoachScreen() {
  useAccentPhase(useToday().clockPhase);
  const coach = useCoach();
  const c = ar.coach;
  return (
    <Screen>
      <T variant="pageTitle" accessibilityRole="header">
        {ar.tabs.coach}
      </T>
      {coach.status === 'ready' ? (
        <Chat />
      ) : coach.status === 'unset' ? (
        <Card title={c.unsetTitle}>
          <Muted>{c.unsetBody}</Muted>
          <Row>
            <Button label={ar.settings.open} onPress={() => router.push('/settings')} />
          </Row>
        </Card>
      ) : null}
    </Screen>
  );
}

function Chat() {
  const { colors, accent } = useTheme();
  const chat = useChat();
  const c = ar.coach;
  return (
    <Card title={c.title} why={c.why}>
      {chat.messages.length ? (
        <View style={styles.chat}>
          {chat.messages.map((m, i) => {
            const mine = m.role === 'user';
            return (
              <View
                key={i}
                accessible
                accessibilityLabel={`${mine ? c.you : c.coachName}: ${m.content || c.typing}`}
                accessibilityLiveRegion={m.pending ? 'polite' : 'none'}
                style={[
                  styles.bubble,
                  mine
                    ? { backgroundColor: accent, alignSelf: 'flex-start' }
                    : { backgroundColor: colors.bg, alignSelf: 'flex-end' },
                ]}
              >
                <T variant="body" selectable style={mine ? { color: colors.on } : undefined}>
                  {m.content || (m.pending ? c.typing : '')}
                </T>
              </View>
            );
          })}
        </View>
      ) : (
        <Row>
          {c.starters.map((t) => (
            <ChipButton key={t} label={t} onPress={() => chat.send(t)} />
          ))}
        </Row>
      )}
      <StatusMsg text={chat.msg} />
      <Field label={c.field} placeholder={c.fieldPh} rows={2} value={chat.draft} onChangeText={chat.setDraft} />
      <Row>
        <Button
          label={chat.busy ? ar.ai.wait : c.send}
          kind="primary"
          disabled={chat.busy}
          onPress={() => chat.send(chat.draft)}
        />
        {chat.messages.length ? <Button label={c.newChat} disabled={chat.busy} onPress={chat.reset} /> : null}
      </Row>
      <SwitchRow label={c.share} value={chat.share} onChange={chat.setShare} />
    </Card>
  );
}

const styles = StyleSheet.create({
  chat: { gap: 8 },
  bubble: { paddingVertical: 9, paddingHorizontal: 13, borderRadius: 8, maxWidth: '88%' },
});
