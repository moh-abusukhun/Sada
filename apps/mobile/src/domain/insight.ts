import { HABIT_TARGET_DAYS } from './habit';
import type { DayKey } from './time';

/** The day fields the Journal and Insight read (a subset of the `day` row). */
export interface DayContent {
  date: DayKey;
  wake: string | null;
  wish: string | null;
  outcome: string | null;
  obstacle: string | null;
  cue: string | null;
  action: string | null;
  writing: string | null;
  dream: string | null;
  selfTalk: string | null;
  question: string | null;
  incubProblem: string | null;
  incubPrep: string | null;
  incubBack: string | null;
  napQuestion: string | null;
  napNote: string | null;
  vizDone: boolean;
  affDone: boolean;
  dreamDone: boolean;
}

const has = (s: string | null | undefined) => !!(s ?? '').trim();

/** Prototype `hasContent`: anything written or done that day, including evidence and captures. */
export function hasContent(d: DayContent | null | undefined, evidence = 0, captures = 0): boolean {
  if (!d) return evidence > 0 || captures > 0;
  return (
    has(d.wake) ||
    has(d.wish) ||
    has(d.outcome) ||
    has(d.obstacle) ||
    has(d.cue) ||
    has(d.writing) ||
    has(d.question) ||
    has(d.selfTalk) ||
    has(d.dream) ||
    captures > 0 ||
    evidence > 0 ||
    has(d.incubProblem) ||
    has(d.incubBack) ||
    has(d.napQuestion) ||
    has(d.napNote) ||
    d.vizDone ||
    d.affDone ||
    d.dreamDone
  );
}

/** Prototype `mDone`: the morning session counts as done. */
export const morningDone = (d: DayContent | null | undefined) =>
  !!d && (has(d.wake) || has(d.wish) || d.vizDone || d.affDone);

/** Prototype `eDone`: the evening session counts as done. */
export const eveningDone = (d: DayContent | null | undefined) =>
  !!d && (has(d.writing) || has(d.question) || d.dreamDone);

export interface WeekColumn {
  date: DayKey;
  evidence: number;
  /** Bar height in px (max 72, 3 when zero), as in the prototype. */
  barHeight: number;
  morning: boolean;
  evening: boolean;
  isToday: boolean;
}

/** F-17 "آخر 7 أيام": one column per day, oldest first. */
export function weekColumns(
  keys: DayKey[],
  today: DayKey,
  days: Record<DayKey, DayContent | undefined>,
  evidence: Record<DayKey, number | undefined>,
): WeekColumn[] {
  const vals = keys.map((k) => evidence[k] ?? 0);
  const max = Math.max(1, ...vals);
  return keys.map((k, i) => ({
    date: k,
    evidence: vals[i],
    barHeight: vals[i] ? Math.round((vals[i] / max) * 72) : 3,
    morning: morningDone(days[k]),
    evening: eveningDone(days[k]),
    isToday: k === today,
  }));
}

export interface Rate {
  hits: number;
  total: number;
}

export interface Calibration {
  resolved: number;
  /** Percentage of resolved hunches that came true, rounded. */
  overallPct: number | null;
  high: Rate;
  low: Rate;
}

/** F-08/F-17 "معايرة الحدس": hit rate overall and split at 80 % confidence. */
export function calibration(hunches: { confidence: number; result: 'hit' | 'miss' | null }[]): Calibration {
  const res = hunches.filter((h) => h.result);
  const rate = (a: typeof res): Rate => ({ hits: a.filter((h) => h.result === 'hit').length, total: a.length });
  const all = rate(res);
  return {
    resolved: res.length,
    overallPct: res.length ? Math.round((all.hits / all.total) * 100) : null,
    high: rate(res.filter((h) => h.confidence >= 80)),
    low: rate(res.filter((h) => h.confidence < 80)),
  };
}

export { HABIT_TARGET_DAYS };
