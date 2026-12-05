import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ar } from '../../src/copy/ar';
import { PHASES, parsePhase, type Phase } from '../../src/domain/time';
import { useAccentPhase } from '../../src/hooks/useAccentPhase';
import { useToday } from '../../src/hooks/useToday';
import { Screen } from '../../src/ui/Screen';
import { Segmented } from '../../src/ui/Segmented';
import { T } from '../../src/ui/Text';

const OPTIONS = PHASES.map((p) => ({ value: p, label: ar.phases[p].label }));

/**
 * Today (اليوم): greeting, segmented control صباح / نهار / مساء, then the
 * phase's cards (Phase 1). Opens on the clock phase, or on `?phase=` from a
 * reminder deep link (sada://today?phase=evening).
 */
export default function TodayScreen() {
  const { clockPhase } = useToday();
  const params = useLocalSearchParams<{ phase?: string }>();
  const [chosen, setChosen] = useState<Phase>(clockPhase);
  // A `?phase=` deep link wins until the user picks a segment themselves.
  const phase = params.phase ? parsePhase(params.phase, chosen) : chosen;

  useAccentPhase(phase);

  const choose = (p: Phase) => {
    setChosen(p);
    if (params.phase) router.setParams({ phase: undefined });
  };

  return (
    <Screen>
      <T variant="hello" accessibilityRole="header">
        {ar.phases[phase].hello}
      </T>
      <Segmented label={ar.phaseSegLabel} options={OPTIONS} value={phase} onChange={choose} />
      <T variant="why" muted>
        {ar.comingSoon}
      </T>
    </Screen>
  );
}
