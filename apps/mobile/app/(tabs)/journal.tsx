import { ar } from '../../src/copy/ar';
import { useAccentPhase } from '../../src/hooks/useAccentPhase';
import { useToday } from '../../src/hooks/useToday';
import { Card } from '../../src/ui/Card';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';

/** الدفتر (F-15). Day records arrive in Phase 2; the empty state is the prototype's. */
export default function JournalScreen() {
  useAccentPhase(useToday().clockPhase);
  return (
    <Screen>
      <T variant="pageTitle" accessibilityRole="header">
        {ar.tabs.journal}
      </T>
      <Card title={ar.journal.emptyTitle}>
        <T variant="body" muted>
          {ar.journal.emptyBody}
        </T>
      </Card>
    </Screen>
  );
}
