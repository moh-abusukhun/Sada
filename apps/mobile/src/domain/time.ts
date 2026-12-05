/**
 * Day and phase rules (PLAN.md §0). Pure functions: the current time is always
 * passed in, never read here, so every rule is unit-testable.
 */

/** A day ends at 04:00: anything before 4 AM belongs to the previous day (owner, 5 Dec 2026). */
export const DEFAULT_ROLLOVER_HOUR = 4;

export type Phase = 'morning' | 'day' | 'evening';

export const PHASES: readonly Phase[] = ['morning', 'day', 'evening'];

/** A calendar day as stored in SQLite: 'YYYY-MM-DD'. */
export type DayKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

/** Local-calendar key of a Date, ignoring the rollover (prototype `keyOf`). */
export function calendarKey(d: Date): DayKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * The day an instant belongs to. Times before `rolloverHour` (local time) count
 * as the previous calendar day, so 02:30 on 6 Dec is still 5 Dec.
 */
export function dayKeyFor(now: Date, rolloverHour: number = DEFAULT_ROLLOVER_HOUR): DayKey {
  if (!Number.isInteger(rolloverHour) || rolloverHour < 0 || rolloverHour > 23) {
    throw new RangeError(`rolloverHour must be an integer 0-23, got ${rolloverHour}`);
  }
  if (now.getHours() >= rolloverHour) return calendarKey(now);
  // Construct from parts (not by subtracting 24 h) so DST changes cannot skip a day.
  return calendarKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
}

/** Morning 04:00–11:59, day 12:00–17:59, evening 18:00–03:59 (prototype `autoPhase`). */
export function phaseFor(now: Date): Phase {
  const hr = now.getHours();
  if (hr >= 4 && hr < 12) return 'morning';
  if (hr >= 12 && hr < 18) return 'day';
  return 'evening';
}

const KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== 'string') return false;
  const m = KEY_RE.exec(value);
  if (!m) return false;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return calendarKey(d) === value;
}

/** Local midnight of a day key (prototype `toDate`). */
export function dateFromKey(key: DayKey): Date {
  if (!isDayKey(key)) throw new RangeError(`Not a day key: ${key}`);
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = dateFromKey(key);
  return calendarKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n));
}

/** The last `n` day keys ending with `today`, oldest first (prototype `lastKeys`). */
export function lastDayKeys(today: DayKey, n: number): DayKey[] {
  const out: DayKey[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(today, -i));
  return out;
}

/** Parses the `?phase=` route param; anything else falls back. */
export function parsePhase(value: unknown, fallback: Phase): Phase {
  return typeof value === 'string' && (PHASES as readonly string[]).includes(value)
    ? (value as Phase)
    : fallback;
}
