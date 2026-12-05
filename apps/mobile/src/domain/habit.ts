/** Automaticity takes about 66 repetitions on average (F-05 why-line). */
export const HABIT_TARGET_DAYS = 66;

/** Meter fill, 0–100, as in the prototype. */
export function habitMeterPercent(daysPerformed: number): number {
  return Math.min(100, Math.round((Math.max(0, daysPerformed) / HABIT_TARGET_DAYS) * 100));
}
