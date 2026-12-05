import { getUserVersion, LATEST_VERSION, migrate, MIGRATIONS, type Migration } from '../migrations';
import { openRawTestDb } from '../../test/testDb';

const tables = async (db: ReturnType<typeof openRawTestDb>) =>
  (await db.getAllAsync<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name", [])).map(
    (r) => r.name,
  );

describe('P0 migrations', () => {
  it('creates every table from ARCHITECTURE.md §4 and records the version', async () => {
    const db = openRawTestDb();
    expect(await migrate(db)).toBe(LATEST_VERSION);
    expect(await getUserVersion(db)).toBe(LATEST_VERSION);
    expect(await tables(db)).toEqual(
      [
        'affirmation',
        'audio_cache',
        'capture',
        'counter',
        'day',
        'evidence',
        'habit',
        'hunch',
        'insight',
        'settings',
      ].sort(),
    );
  });

  it('is idempotent', async () => {
    const db = openRawTestDb();
    await migrate(db);
    await db.runAsync("INSERT INTO settings (key, value, updated_at) VALUES ('name', '\"x\"', 1)", []);
    await migrate(db);
    expect(await db.getFirstAsync('SELECT key FROM settings', [])).toEqual({ key: 'name' });
  });

  it('turns on foreign keys', async () => {
    const db = openRawTestDb();
    await migrate(db);
    expect(await db.getFirstAsync('PRAGMA foreign_keys', [])).toEqual({ foreign_keys: 1 });
  });

  it('rolls back a failing migration and keeps the previous version', async () => {
    const db = openRawTestDb();
    const broken: Migration[] = [
      ...MIGRATIONS,
      { version: MIGRATIONS.length + 1, name: 'broken', sql: 'CREATE TABLE ok (x); CREATE TABLE day (dup);' },
    ];
    await expect(migrate(db, broken)).rejects.toThrow();
    expect(await getUserVersion(db)).toBe(LATEST_VERSION);
    expect(await tables(db)).not.toContain('ok');
  });

  it('refuses a database written by a newer app', async () => {
    const db = openRawTestDb();
    await db.execAsync(`PRAGMA user_version = ${LATEST_VERSION + 1};`);
    await expect(migrate(db)).rejects.toThrow(/newer than this app/);
  });

  it('requires migrations numbered 1..n', async () => {
    const db = openRawTestDb();
    await expect(migrate(db, [{ version: 2, name: 'gap', sql: '' }])).rejects.toThrow(/numbered/);
  });
});
