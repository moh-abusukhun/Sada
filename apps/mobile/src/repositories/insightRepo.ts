import type { DayKey } from '../domain/time';
import type { Db, RepoDeps } from '../db/types';

export interface Insight {
  id: string;
  text: string;
  createdDate: DayKey;
}

/** Saved pattern analyses (F-17). History is kept; the screen shows the latest. */
export function createInsightRepo(db: Db, deps: RepoDeps) {
  return {
    async add(text: string, createdDate: DayKey): Promise<Insight> {
      const id = deps.newId();
      await db.runAsync('INSERT INTO insight (id, text, created_date, updated_at) VALUES (?, ?, ?, ?)', [
        id,
        text,
        createdDate,
        deps.now(),
      ]);
      return { id, text, createdDate };
    },

    async latest(): Promise<Insight | null> {
      const r = await db.getFirstAsync<{ id: string; text: string; created_date: string }>(
        'SELECT id, text, created_date FROM insight ORDER BY updated_at DESC, rowid DESC LIMIT 1',
        [],
      );
      return r ? { id: r.id, text: r.text, createdDate: r.created_date } : null;
    },
  };
}

export type InsightRepo = ReturnType<typeof createInsightRepo>;
