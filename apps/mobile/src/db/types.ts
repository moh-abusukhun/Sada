/**
 * The slice of expo-sqlite's `SQLiteDatabase` that repositories use. Keeping it
 * this small lets tests run the real SQL against an in-memory SQLite in Node.
 */
export type SqlValue = string | number | null;

export interface RunResult {
  changes: number;
  lastInsertRowId: number;
}

export interface Db {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlValue[]): Promise<RunResult>;
  getFirstAsync<T>(sql: string, params: SqlValue[]): Promise<T | null>;
  getAllAsync<T>(sql: string, params: SqlValue[]): Promise<T[]>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

/** Injected into repositories so tests control time and ids. */
export interface RepoDeps {
  now: () => number;
  newId: () => string;
}
