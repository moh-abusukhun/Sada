import { View } from 'react-native';
import { ar } from '../../src/copy/ar';
import { formatDayLong } from '../../src/domain/format';
import { habitMeterPercent } from '../../src/domain/habit';
import { useInsight } from '../../src/features/insight/useInsight';
import { Stats, WeekChart } from '../../src/features/insight/WeekChart';
import { useAccentPhase } from '../../src/hooks/useAccentPhase';
import { useToday } from '../../src/hooks/useToday';
import { Chip, List, ListItem, Meter, Muted } from '../../src/ui/bits';
import { Card } from '../../src/ui/Card';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';

/** البصيرة (F-17). The AI pattern button arrives with the coach in Phase 4. */
export default function InsightScreen() {
  const { clockPhase, dayKey } = useToday();
  useAccentPhase(clockPhase);
  const data = useInsight(dayKey);
  const c = ar.insight;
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
            <Muted>{c.patterns.notYet}</Muted>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
