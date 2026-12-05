import { dayKeyFor, phaseFor, type DayKey, type Phase } from '../domain/time';
import { useNow } from './useNow';

/** Today's day key (04:00 rollover) and the clock phase, kept current. */
export function useToday(): { dayKey: DayKey; clockPhase: Phase } {
  const now = useNow();
  return { dayKey: dayKeyFor(now), clockPhase: phaseFor(now) };
}
