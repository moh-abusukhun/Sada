import type { DayKey } from '../domain/time';
import type { Db } from '../db/types';

/** Daily counters, e.g. hidden messages shown (F-21, F-22). */
export function createCounterRepo(db: Db) {
  return {
    async increment(name: string, date: DayKey, by = 1): Promise<number> {
      await db.runAsync(
        `INSERT INTO counter (name, date, value) VALUES (?, ?, ?)
         ON CONFLICT(name, date) DO UPDATE SET value = value + excluded.value`,
        [name, date, by],
      );
      return this.get(name, date);
    },

    async get(name: string, date: DayKey): Promise<number> {
      const r = await db.getFirstAsync<{ value: number }>('SELECT value FROM counter WHERE name = ? AND date = ?', [
        name,
        date,
      ]);
      return r?.value ?? 0;
    },
  };
}

export type CounterRepo = ReturnType<typeof createCounterRepo>;
