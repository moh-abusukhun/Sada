import type { DayKey } from '../domain/time';
import type { Db, RepoDeps } from '../db/types';

export interface Habit {
  id: string;
  cue: string;
  action: string;
  createdDate: DayKey;
  archived: boolean;
  updatedAt: number;
}

interface HabitRow {
  id: string;
  cue: string;
  action: string;
  created_date: string;
  archived: number;
  updated_at: number;
}

const fromRow = (r: HabitRow): Habit => ({
  id: r.id,
  cue: r.cue,
  action: r.action,
  createdDate: r.created_date,
  archived: r.archived === 1,
  updatedAt: r.updated_at,
});

/** If–then habits (F-02, F-05). Deletes are soft (tombstone) for future sync. */
export function createHabitRepo(db: Db, deps: RepoDeps) {
  return {
    async create(input: { cue: string; action: string; createdDate: DayKey }): Promise<Habit> {
      const cue = input.cue.trim();
      const action = input.action.trim();
      if (!cue || !action) throw new Error('A habit needs both a cue and an action');
      const id = deps.newId();
      await db.runAsync(
        'INSERT INTO habit (id, cue, action, created_date, updated_at) VALUES (?, ?, ?, ?, ?)',
        [id, cue, action, input.createdDate, deps.now()],
      );
      return (await this.get(id))!;
    },

    async get(id: string): Promise<Habit | null> {
      const r = await db.getFirstAsync<HabitRow>(
        'SELECT * FROM habit WHERE id = ? AND deleted_at IS NULL',
        [id],
      );
      return r ? fromRow(r) : null;
    },

    /** Active habits (not archived, not deleted), oldest first. */
    async listActive(): Promise<Habit[]> {
      const rows = await db.getAllAsync<HabitRow>(
        'SELECT * FROM habit WHERE deleted_at IS NULL AND archived = 0 ORDER BY created_date, rowid',
        [],
      );
      return rows.map(fromRow);
    },

    async setArchived(id: string, archived: boolean): Promise<void> {
      await db.runAsync('UPDATE habit SET archived = ?, updated_at = ? WHERE id = ?', [
        archived ? 1 : 0,
        deps.now(),
        id,
      ]);
    },

    async softDelete(id: string): Promise<void> {
      const now = deps.now();
      await db.runAsync('UPDATE habit SET deleted_at = ?, updated_at = ? WHERE id = ?', [now, now, id]);
    },
  };
}

export type HabitRepo = ReturnType<typeof createHabitRepo>;
