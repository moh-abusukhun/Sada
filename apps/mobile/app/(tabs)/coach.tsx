import { ar } from '../../src/copy/ar';
import { useAccentPhase } from '../../src/hooks/useAccentPhase';
import { useToday } from '../../src/hooks/useToday';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';

/** F-16, Phase 4. */
export default function CoachScreen() {
  useAccentPhase(useToday().clockPhase);
  return (
    <Screen>
      <T variant="pageTitle" accessibilityRole="header">
        {ar.tabs.coach}
      </T>
      <T variant="why" muted>
        {ar.comingSoon}
      </T>
    </Screen>
  );
}
