import Database from 'better-sqlite3';
import { migrate } from '../db/migrations';
import type { Db, RepoDeps, SqlValue } from '../db/types';

/**
 * The repositories' `Db` interface over an in-memory better-sqlite3 database,
 * so tests run the real SQL and constraints in Node.
 */
export function openRawTestDb(): Db & { close: () => void } {
  const raw = new Database(':memory:');
  let depth = 0;
  return {
    async execAsync(sql) {
      raw.exec(sql);
    },
    async runAsync(sql, params: SqlValue[]) {
      const r = raw.prepare(sql).run(...params);
      return { changes: r.changes, lastInsertRowId: Number(r.lastInsertRowid) };
    },
    async getFirstAsync<T>(sql: string, params: SqlValue[]) {
      const stmt = raw.prepare(sql);
      const row = stmt.reader ? stmt.get(...params) : (stmt.run(...params), undefined);
      return (row ?? null) as T | null;
    },
    async getAllAsync<T>(sql: string, params: SqlValue[]) {
      return raw.prepare(sql).all(...params) as T[];
    },
    async withTransactionAsync(task) {
      if (depth > 0) throw new Error('nested transactions are not supported');
      depth++;
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      } finally {
        depth--;
      }
    },
    close: () => raw.close(),
  };
}

export async function openTestDb() {
  const db = openRawTestDb();
  await migrate(db);
  return db;
}

/** Deterministic clock and ids for repository tests. */
export function testDeps(start = 1_000): RepoDeps & { tick: (ms?: number) => void } {
  let t = start;
  let n = 0;
  return {
    now: () => t,
    newId: () => `id-${++n}`,
    tick: (ms = 1) => {
      t += ms;
    },
  };
}
