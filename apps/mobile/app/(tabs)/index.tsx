import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ar } from '../../src/copy/ar';
import { PHASES, parsePhase, type Phase } from '../../src/domain/time';
import { SoundPanel } from '../../src/features/sound/SoundPanel';
import { PhaseCards } from '../../src/features/today/PhaseCards';
import { useTodayStore } from '../../src/features/today/TodayStore';
import { useAccentPhase } from '../../src/hooks/useAccentPhase';
import { useToday } from '../../src/hooks/useToday';
import { Screen } from '../../src/ui/Screen';
import { Segmented } from '../../src/ui/Segmented';
import { T } from '../../src/ui/Text';

const OPTIONS = PHASES.map((p) => ({ value: p, label: ar.phases[p].label }));

/**
 * Today (اليوم): greeting, segmented control صباح / نهار / مساء, then the
 * phase's cards in the prototype's order. Opens on the clock phase, or on `?phase=` from a
 * reminder deep link (sada://today?phase=evening).
 */
export default function TodayScreen() {
  const { clockPhase, dayKey } = useToday();
  const params = useLocalSearchParams<{ phase?: string }>();
  // The user's pick holds for the rest of the day; a new day opens on the clock phase.
  const [chosen, setChosen] = useState<{ dayKey: string; phase: Phase }>({ dayKey, phase: clockPhase });
  const base = chosen.dayKey === dayKey ? chosen.phase : clockPhase;
  // A `?phase=` deep link wins until the user picks a segment themselves.
  const phase = params.phase ? parsePhase(params.phase, base) : base;

  useAccentPhase(phase);

  const { actions } = useTodayStore();
  useFocusEffect(
    useCallback(() => {
      void actions.reload().catch(() => undefined);
    }, [actions]),
  );

  const choose = (p: Phase) => {
    setChosen({ dayKey, phase: p });
    if (params.phase) router.setParams({ phase: undefined });
  };

  return (
    <Screen>
      <T variant="hello" accessibilityRole="header">
        {ar.phases[phase].hello}
      </T>
      <Segmented label={ar.phaseSegLabel} options={OPTIONS} value={phase} onChange={choose} />
      <SoundPanel />
      <PhaseCards phase={phase} />
    </Screen>
  );
}
