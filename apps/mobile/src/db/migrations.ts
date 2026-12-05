import type { Db } from './types';

/**
 * Numbered migrations, bundled with the app and run at launch before the first
 * screen (ARCHITECTURE.md §4). Never edit a shipped migration: add a new one.
 * `PRAGMA user_version` records the last one applied.
 */
export interface Migration {
  version: number;
  name: string;
  sql: string;
}

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: 'initial schema',
    sql: `
CREATE TABLE day (
  date TEXT PRIMARY KEY,
  wake TEXT, wish TEXT, outcome TEXT, obstacle TEXT, cue TEXT, action TEXT,
  writing TEXT, dream TEXT, self_talk TEXT, question TEXT,
  incub_problem TEXT, incub_prep TEXT, incub_back TEXT,
  incub_stage TEXT NOT NULL DEFAULT 'idle' CHECK (incub_stage IN ('idle','prep','break','back','done')),
  incub_stage_ends_at INTEGER,
  nap_question TEXT, nap_note TEXT,
  nap_ends_at INTEGER,
  viz_done INTEGER NOT NULL DEFAULT 0, aff_done INTEGER NOT NULL DEFAULT 0, dream_done INTEGER NOT NULL DEFAULT 0,
  morning_done_at INTEGER, evening_done_at INTEGER,
  updated_at INTEGER NOT NULL
);

CREATE TABLE habit (
  id TEXT PRIMARY KEY, cue TEXT NOT NULL, action TEXT NOT NULL,
  created_date TEXT NOT NULL, archived INTEGER NOT NULL DEFAULT 0,
  deleted_at INTEGER, updated_at INTEGER NOT NULL
);

CREATE TABLE evidence (
  habit_id TEXT NOT NULL REFERENCES habit(id),
  date TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0 CHECK (count >= 0),
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (habit_id, date)
);

CREATE TABLE capture (
  id TEXT PRIMARY KEY, date TEXT NOT NULL, text TEXT NOT NULL,
  created_at INTEGER NOT NULL, deleted_at INTEGER, updated_at INTEGER NOT NULL
);
CREATE INDEX capture_date ON capture(date);

CREATE TABLE hunch (
  id TEXT PRIMARY KEY, text TEXT NOT NULL,
  confidence INTEGER NOT NULL CHECK (confidence BETWEEN 50 AND 100 AND confidence % 10 = 0),
  created_date TEXT NOT NULL,
  result TEXT CHECK (result IN ('hit','miss')), resolved_date TEXT,
  deleted_at INTEGER, updated_at INTEGER NOT NULL
);

CREATE TABLE affirmation (
  id TEXT PRIMARY KEY, text TEXT NOT NULL, audio_path TEXT,
  sort INTEGER NOT NULL DEFAULT 0, deleted_at INTEGER, updated_at INTEGER NOT NULL
);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL);

CREATE TABLE insight (id TEXT PRIMARY KEY, text TEXT NOT NULL, created_date TEXT NOT NULL, updated_at INTEGER NOT NULL);

CREATE TABLE audio_cache (
  key TEXT PRIMARY KEY, path TEXT NOT NULL, bytes INTEGER, created_at INTEGER NOT NULL
);

CREATE TABLE counter (name TEXT NOT NULL, date TEXT NOT NULL, value INTEGER NOT NULL,
  PRIMARY KEY (name, date));
`,
  },
];

export const LATEST_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;

export async function getUserVersion(db: Db): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  return row?.user_version ?? 0;
}

/**
 * Brings the database to the latest version. Each migration runs in its own
 * transaction together with its `user_version` bump, so a failure leaves the
 * database at the previous version rather than half-migrated.
 */
export async function migrate(db: Db, migrations: readonly Migration[] = MIGRATIONS): Promise<number> {
  assertOrdered(migrations);
  // WAL cannot be switched on inside a transaction.
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await db.execAsync('PRAGMA foreign_keys = ON;');

  let current = await getUserVersion(db);
  const latest = migrations.length ? migrations[migrations.length - 1].version : 0;
  if (current > latest) {
    throw new Error(
      `Database version ${current} is newer than this app (${latest}). Update the app before opening it.`,
    );
  }
  for (const m of migrations) {
    if (m.version <= current) continue;
    await db.withTransactionAsync(async () => {
      await db.execAsync(m.sql);
      await db.execAsync(`PRAGMA user_version = ${m.version};`);
    });
    current = m.version;
  }
  return current;
}

function assertOrdered(migrations: readonly Migration[]) {
  migrations.forEach((m, i) => {
    if (!Number.isInteger(m.version) || m.version !== i + 1) {
      throw new Error(`Migrations must be numbered 1..n in order; found ${m.version} at position ${i}`);
    }
  });
}
