import type { DayKey } from '../domain/time';
import type { Db, RepoDeps } from '../db/types';

export type HunchResult = 'hit' | 'miss';

export interface Hunch {
  id: string;
  text: string;
  confidence: number;
  createdDate: DayKey;
  result: HunchResult | null;
  resolvedDate: DayKey | null;
}

interface HunchRow {
  id: string;
  text: string;
  confidence: number;
  created_date: string;
  result: HunchResult | null;
  resolved_date: string | null;
}

const fromRow = (r: HunchRow): Hunch => ({
  id: r.id,
  text: r.text,
  confidence: r.confidence,
  createdDate: r.created_date,
  result: r.result,
  resolvedDate: r.resolved_date,
});

/** Confidence is 50–100 in steps of 10 (prototype slider, F-08). */
export function isValidConfidence(n: number): boolean {
  return Number.isInteger(n) && n >= 50 && n <= 100 && n % 10 === 0;
}

/** Hunch log (F-08). */
export function createHunchRepo(db: Db, deps: RepoDeps) {
  return {
    async add(input: { text: string; confidence: number; createdDate: DayKey }): Promise<Hunch> {
      const text = input.text.trim();
      if (!text) throw new Error('Empty hunch');
      if (!isValidConfidence(input.confidence)) throw new RangeError('confidence must be 50–100 in steps of 10');
      const id = deps.newId();
      await db.runAsync('INSERT INTO hunch (id, text, confidence, created_date, updated_at) VALUES (?, ?, ?, ?, ?)', [
        id,
        text,
        input.confidence,
        input.createdDate,
        deps.now(),
      ]);
      return {
        id,
        text,
        confidence: input.confidence,
        createdDate: input.createdDate,
        result: null,
        resolvedDate: null,
      };
    },

    async resolve(id: string, result: HunchResult, resolvedDate: DayKey): Promise<void> {
      await db.runAsync('UPDATE hunch SET result = ?, resolved_date = ?, updated_at = ? WHERE id = ?', [
        result,
        resolvedDate,
        deps.now(),
        id,
      ]);
    },

    async listOpen(): Promise<Hunch[]> {
      const rows = await db.getAllAsync<HunchRow>(
        'SELECT * FROM hunch WHERE deleted_at IS NULL AND result IS NULL ORDER BY created_date, rowid',
        [],
      );
      return rows.map(fromRow);
    },

    async listAll(): Promise<Hunch[]> {
      const rows = await db.getAllAsync<HunchRow>(
        'SELECT * FROM hunch WHERE deleted_at IS NULL ORDER BY created_date, rowid',
        [],
      );
      return rows.map(fromRow);
    },

    async softDelete(id: string): Promise<void> {
      const now = deps.now();
      await db.runAsync('UPDATE hunch SET deleted_at = ?, updated_at = ? WHERE id = ?', [now, now, id]);
    },
  };
}

export type HunchRepo = ReturnType<typeof createHunchRepo>;
