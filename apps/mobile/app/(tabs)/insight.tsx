import { useState } from 'react';
import { View } from 'react-native';
import { ar } from '../../src/copy/ar';
import { useRepositories } from '../../src/db/RepositoriesProvider';
import { buildContext } from '../../src/domain/coachContext';
import { aiMessage } from '../../src/features/coach/aiMessage';
import { formatDayLong } from '../../src/domain/format';
import { habitMeterPercent } from '../../src/domain/habit';
import { useInsight } from '../../src/features/insight/useInsight';
import { Stats, WeekChart } from '../../src/features/insight/WeekChart';
import { useAccentPhase } from '../../src/hooks/useAccentPhase';
import { useToday } from '../../src/hooks/useToday';
import { useCoach } from '../../src/providers/CoachProvider';
import { loadSnapshot } from '../../src/services/notebook';
import { Button } from '../../src/ui/Button';
import { Chip, List, ListItem, Meter, Muted, Row, StatusMsg } from '../../src/ui/bits';
import { Card } from '../../src/ui/Card';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';

/** البصيرة (F-17). */
export default function InsightScreen() {
  const { clockPhase, dayKey } = useToday();
  useAccentPhase(clockPhase);
  const repos = useRepositories();
  const { client } = useCoach();
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const data = useInsight(dayKey, version);
  const c = ar.insight;

  // PROTOTYPE `aiPatterns`: habits and the last 7 days go to Claude only on this tap.
  const patterns = async () => {
    if (!client || busy) return;
    setMsg(null);
    const context = buildContext(await loadSnapshot(repos), 7);
    if (!context) {
      setMsg(ar.ai.patternsEmpty);
      return;
    }
    setBusy(true);
    try {
      const t = await client.generate({ kind: 'patterns', context });
      if (t) {
        await repos.insights.add(t, dayKey);
        setVersion((v) => v + 1);
      } else setMsg(ar.ai.patternsNone);
    } catch (e) {
      setMsg(aiMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Screen>
      <T variant="pageTitle" accessibilityRole="header">
        {ar.tabs.insight}
      </T>
      {data ? (
        <>
          <Card title={c.week.title} why={c.week.why}>
            <WeekChart columns={data.week} />
            <Stats
              items={[
                { value: String(data.practiceDays), label: c.week.practiceDays },
                { value: String(data.evidenceTotal), label: c.week.evidence },
                { value: String(data.habits.length), label: c.week.habits },
              ]}
            />
          </Card>
          <Card title={c.curve.title} why={c.curve.why}>
            {data.habits.length ? (
              <List>
                {data.habits.map((h) => (
                  <ListItem key={h.id}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <T variant="body">{ar.journal.plan(h.cue, h.action)}</T>
                      <T variant="small" muted style={{ fontSize: 13 }}>
                        {c.curve.meta(h.days, formatDayLong(h.createdDate))}
                      </T>
                      <Meter percent={habitMeterPercent(h.days)} />
                    </View>
                  </ListItem>
                ))}
              </List>
            ) : (
              <Muted>{c.curve.empty}</Muted>
            )}
          </Card>
          <Card title={c.calibration.title} why={c.calibration.why}>
            {data.calibration.overallPct != null ? (
              <Stats
                items={[
                  { value: `${data.calibration.overallPct}%`, label: c.calibration.overall },
                  {
                    value: c.calibration.rate(data.calibration.high.hits, data.calibration.high.total),
                    label: c.calibration.high,
                  },
                  {
                    value: c.calibration.rate(data.calibration.low.hits, data.calibration.low.total),
                    label: c.calibration.low,
                  },
                ]}
              />
            ) : (
              <Muted>{c.calibration.empty}</Muted>
            )}
          </Card>
          <Card title={c.patterns.title} why={c.patterns.why}>
            {data.latest ? (
              <>
                <T variant="body" selectable>
                  {data.latest.text}
                </T>
                <View style={{ flexDirection: 'row' }}>
                  <Chip label={c.patterns.last(formatDayLong(data.latest.createdDate))} />
                </View>
              </>
            ) : null}
            {client ? (
              <Row>
                <Button label={busy ? ar.ai.wait : ar.ai.patterns} kind="primary" disabled={busy} onPress={patterns} />
              </Row>
            ) : (
              <Muted>{c.patterns.notYet}</Muted>
            )}
            <StatusMsg text={msg} />
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
