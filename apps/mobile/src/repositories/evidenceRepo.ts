import type { DayKey } from '../domain/time';
import type { Db, RepoDeps } from '../db/types';

/** Evidence counts per habit per day (F-05). Counts never go below zero. */
export function createEvidenceRepo(db: Db, deps: Pick<RepoDeps, 'now'>) {
  return {
    async get(habitId: string, date: DayKey): Promise<number> {
      const r = await db.getFirstAsync<{ count: number }>(
        'SELECT count FROM evidence WHERE habit_id = ? AND date = ?',
        [habitId, date],
      );
      return r?.count ?? 0;
    },

    /** Adds `delta` (may be negative) and returns the new count, clamped at 0. */
    async add(habitId: string, date: DayKey, delta: number): Promise<number> {
      if (!Number.isInteger(delta)) throw new RangeError('delta must be an integer');
      await db.runAsync(
        `INSERT INTO evidence (habit_id, date, count, updated_at) VALUES (?, ?, MAX(0, ?), ?)
         ON CONFLICT(habit_id, date) DO UPDATE SET count = MAX(0, count + ?), updated_at = excluded.updated_at`,
        [habitId, date, delta, deps.now(), delta],
      );
      return this.get(habitId, date);
    },

    /** Number of days on which the habit was performed at least once (prototype `habitDays`). */
    async daysPerformed(habitId: string): Promise<number> {
      const r = await db.getFirstAsync<{ n: number }>(
        'SELECT COUNT(*) AS n FROM evidence WHERE habit_id = ? AND count > 0',
        [habitId],
      );
      return r?.n ?? 0;
    },

    /** Total evidence per day over all time, for live habits. */
    async totalsAll(): Promise<Record<DayKey, number>> {
      const rows = await db.getAllAsync<{ date: string; total: number }>(
        `SELECT e.date AS date, SUM(e.count) AS total FROM evidence e
         JOIN habit h ON h.id = e.habit_id AND h.deleted_at IS NULL
         GROUP BY e.date`,
        [],
      );
      return Object.fromEntries(rows.map((r) => [r.date, r.total]));
    },

    /** Total evidence per day in [from, to] for days that have any (prototype `evTotal`). */
    async totalsByDate(from: DayKey, to: DayKey): Promise<Record<DayKey, number>> {
      const rows = await db.getAllAsync<{ date: string; total: number }>(
        `SELECT e.date AS date, SUM(e.count) AS total FROM evidence e
         JOIN habit h ON h.id = e.habit_id AND h.deleted_at IS NULL
         WHERE e.date >= ? AND e.date <= ? GROUP BY e.date`,
        [from, to],
      );
      return Object.fromEntries(rows.map((r) => [r.date, r.total]));
    },
  };
}

export type EvidenceRepo = ReturnType<typeof createEvidenceRepo>;
