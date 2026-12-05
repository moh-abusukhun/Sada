import type { DayKey } from '../domain/time';
import type { Db, RepoDeps } from '../db/types';

export interface Capture {
  id: string;
  date: DayKey;
  text: string;
  createdAt: number;
}

interface CaptureRow {
  id: string;
  date: string;
  text: string;
  created_at: number;
}

const fromRow = (r: CaptureRow): Capture => ({ id: r.id, date: r.date, text: r.text, createdAt: r.created_at });

/** Quick captures (F-09). */
export function createCaptureRepo(db: Db, deps: RepoDeps) {
  return {
    async add(date: DayKey, text: string): Promise<Capture> {
      const t = text.trim();
      if (!t) throw new Error('Empty capture');
      const id = deps.newId();
      const now = deps.now();
      await db.runAsync('INSERT INTO capture (id, date, text, created_at, updated_at) VALUES (?, ?, ?, ?, ?)', [
        id,
        date,
        t,
        now,
        now,
      ]);
      return { id, date, text: t, createdAt: now };
    },

    async listForDate(date: DayKey): Promise<Capture[]> {
      const rows = await db.getAllAsync<CaptureRow>(
        'SELECT id, date, text, created_at FROM capture WHERE date = ? AND deleted_at IS NULL ORDER BY created_at, rowid',
        [date],
      );
      return rows.map(fromRow);
    },

    /** All live captures, oldest first (Journal). */
    async listAll(): Promise<Capture[]> {
      const rows = await db.getAllAsync<CaptureRow>(
        'SELECT id, date, text, created_at FROM capture WHERE deleted_at IS NULL ORDER BY date, created_at, rowid',
        [],
      );
      return rows.map(fromRow);
    },

    async softDelete(id: string): Promise<void> {
      const now = deps.now();
      await db.runAsync('UPDATE capture SET deleted_at = ?, updated_at = ? WHERE id = ?', [now, now, id]);
    },
  };
}

export type CaptureRepo = ReturnType<typeof createCaptureRepo>;
