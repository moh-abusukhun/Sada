import type { Db, RepoDeps } from '../db/types';

export interface Affirmation {
  id: string;
  text: string;
  audioPath: string | null;
  sort: number;
}

interface AffirmationRow {
  id: string;
  text: string;
  audio_path: string | null;
  sort: number;
}

const fromRow = (r: AffirmationRow): Affirmation => ({ id: r.id, text: r.text, audioPath: r.audio_path, sort: r.sort });

/** Affirmations (F-04). New ones go to the end of the list. */
export function createAffirmationRepo(db: Db, deps: RepoDeps) {
  return {
    async add(text: string): Promise<Affirmation> {
      const t = text.trim();
      if (!t) throw new Error('Empty affirmation');
      const id = deps.newId();
      const last = await db.getFirstAsync<{ s: number | null }>(
        'SELECT MAX(sort) AS s FROM affirmation WHERE deleted_at IS NULL',
        [],
      );
      const sort = (last?.s ?? -1) + 1;
      await db.runAsync('INSERT INTO affirmation (id, text, sort, updated_at) VALUES (?, ?, ?, ?)', [
        id,
        t,
        sort,
        deps.now(),
      ]);
      return { id, text: t, audioPath: null, sort };
    },

    async list(): Promise<Affirmation[]> {
      const rows = await db.getAllAsync<AffirmationRow>(
        'SELECT id, text, audio_path, sort FROM affirmation WHERE deleted_at IS NULL ORDER BY sort, rowid',
        [],
      );
      return rows.map(fromRow);
    },

    async softDelete(id: string): Promise<void> {
      const now = deps.now();
      await db.runAsync('UPDATE affirmation SET deleted_at = ?, updated_at = ? WHERE id = ?', [now, now, id]);
    },
  };
}

export type AffirmationRepo = ReturnType<typeof createAffirmationRepo>;
