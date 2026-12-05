import { ar } from '../../src/copy/ar';
import { DayRecord } from '../../src/features/journal/DayRecord';
import { useJournal } from '../../src/features/journal/useJournal';
import { useAccentPhase } from '../../src/hooks/useAccentPhase';
import { useToday } from '../../src/hooks/useToday';
import { Card } from '../../src/ui/Card';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';

/** الدفتر (F-15): every day with something in it, newest first; the newest is open. */
export default function JournalScreen() {
  useAccentPhase(useToday().clockPhase);
  const entries = useJournal();
  return (
    <Screen>
      <T variant="pageTitle" accessibilityRole="header">
        {ar.tabs.journal}
      </T>
      {entries == null ? null : entries.length ? (
        entries.map((e, i) => <DayRecord key={e.date} entry={e} initiallyOpen={i === 0} />)
      ) : (
        <Card title={ar.journal.emptyTitle}>
          <T variant="body" muted>
            {ar.journal.emptyBody}
          </T>
        </Card>
      )}
    </Screen>
  );
}
