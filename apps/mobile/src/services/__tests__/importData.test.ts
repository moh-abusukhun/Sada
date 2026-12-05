import * as Notifications from 'expo-notifications';
import { createRepositories } from '../../repositories';
import { openTestDb, testDeps } from '../../test/testDb';
import { deleteAllData } from '../deleteAll';
import { buildExport, EXPORT_TABLES } from '../exportData';
import { importData, ImportError, parseExport } from '../importData';

async function fresh() {
  const db = await openTestDb();
  const deps = testDeps(10_000);
  return { db, deps, repos: createRepositories(db, deps) };
}

async function seed(repos: Awaited<ReturnType<typeof fresh>>['repos']) {
  await repos.days.patch('2026-12-05', { wake: 'بحر', question: 'ماذا بعد؟', vizDone: true });
  const h = await repos.habits.create({ cue: 'قهوة', action: 'أقرأ', createdDate: '2026-12-01' });
  await repos.evidence.add(h.id, '2026-12-05', 2);
  await repos.captures.add('2026-12-05', 'فكرة');
  const hu = await repos.hunches.add({ text: 'سيتأجل', confidence: 80, createdDate: '2026-12-04' });
  await repos.hunches.resolve(hu.id, 'hit', '2026-12-05');
  await repos.affirmations.add('أنا هادئ');
  await repos.settings.set('name', 'محمد');
  await repos.settings.set('morning_reminder', { on: true, time: '06:45' });
  await repos.insights.add('نمط', '2026-12-05');
  await repos.counters.increment('hidden_visual', '2026-12-05', 3);
}

const roundTrip = (e: unknown) => parseExport(JSON.stringify(e));

describe('F-23 export → delete everything → import', () => {
  it('restores every table exactly', async () => {
    const { db, repos } = await fresh();
    await seed(repos);
    const before = await buildExport(db, new Date());
    const n = Object.values(before.tables).reduce((a, t) => a + t.length, 0);
    await Notifications.scheduleNotificationAsync({ identifier: 'reminder-morning', content: {}, trigger: null });

    await deleteAllData(db);
    const empty = await buildExport(db, new Date());
    for (const t of EXPORT_TABLES) expect(empty.tables[t]).toEqual([]);
    expect(Notifications.cancelAllScheduledNotificationsAsync).toHaveBeenCalled();

    const sum = await importData(db, roundTrip(before));
    expect(sum).toEqual({ added: n, updated: 0, kept: 0 });
    const after = await buildExport(db, new Date());
    expect(after.tables).toEqual(before.tables);
    expect(await repos.settings.get('name')).toBe('محمد');
    expect((await repos.days.get('2026-12-05'))?.vizDone).toBe(true);
  });

  it('is idempotent: importing the same file again changes nothing', async () => {
    const { db, repos } = await fresh();
    await seed(repos);
    const e = roundTrip(await buildExport(db, new Date()));
    const sum = await importData(db, e);
    expect(sum.added + sum.updated).toBe(0);
    expect(sum.kept).toBeGreaterThan(0);
  });
});

describe('F-23 import merge rules', () => {
  it('keeps the newer side of each row and the larger counter', async () => {
    const a = await fresh();
    await a.repos.days.patch('2026-12-04', { wake: 'قديم في الملف' });
    await a.repos.days.patch('2026-12-05', { wake: 'جديد في الملف' });
    await a.repos.counters.increment('hidden_visual', '2026-12-05', 5);
    const file = roundTrip(await buildExport(a.db, new Date()));

    const b = await fresh();
    b.deps.tick(-5_000); // this device wrote 12-05 earlier than the file
    await b.repos.days.patch('2026-12-05', { wake: 'أقدم هنا' });
    b.deps.tick(50_000); // …and 12-04 later than the file
    await b.repos.days.patch('2026-12-04', { wake: 'أحدث هنا' });
    await b.repos.days.patch('2026-12-06', { wake: 'لا يمسّ' });
    await b.repos.counters.increment('hidden_visual', '2026-12-05', 9);

    const sum = await importData(b.db, file);
    expect(sum).toMatchObject({ updated: 1 });
    expect((await b.repos.days.get('2026-12-05'))?.wake).toBe('جديد في الملف');
    expect((await b.repos.days.get('2026-12-04'))?.wake).toBe('أحدث هنا');
    expect((await b.repos.days.get('2026-12-06'))?.wake).toBe('لا يمسّ');
    expect(await b.repos.counters.get('hidden_visual', '2026-12-05')).toBe(9);
  });

  it('drops recorded audio paths, which belong to the other device', async () => {
    const a = await fresh();
    const af = await a.repos.affirmations.add('نص');
    await a.db.runAsync('UPDATE affirmation SET audio_path = ? WHERE id = ?', ['/a.m4a', af.id]);
    const file = roundTrip(await buildExport(a.db, new Date()));
    const b = await fresh();
    await importData(b.db, file);
    const row = await b.db.getFirstAsync<{ audio_path: string | null }>('SELECT audio_path FROM affirmation', []);
    expect(row?.audio_path).toBeNull();
  });
});

describe('F-23 import validation', () => {
  const code = (fn: () => unknown) => {
    try {
      fn();
    } catch (e) {
      return e instanceof ImportError ? e.code : 'other';
    }
    return 'ok';
  };
  const valid = { format: 'sada-export', version: 1, schema_version: 1, exported_at: 'x', tables: {} };

  it('rejects files that are not Sada backups', () => {
    expect(code(() => parseExport('{oops'))).toBe('not_json');
    expect(code(() => parseExport(JSON.stringify({ ...valid, format: 'other' })))).toBe('wrong_format');
    expect(code(() => parseExport(JSON.stringify({ ...valid, tables: { day: [{ date: { x: 1 } }] } })))).toBe(
      'wrong_format',
    );
    expect(code(() => parseExport(JSON.stringify({ ...valid, schema_version: 99 })))).toBe('newer_schema');
    expect(code(() => parseExport(JSON.stringify(valid)))).toBe('ok');
  });

  it('refuses unknown columns and broken rows, changing nothing', async () => {
    const { db, repos } = await fresh();
    await repos.days.patch('2026-12-05', { wake: 'باقٍ' });
    const bad = (tables: object) => parseExport(JSON.stringify({ ...valid, tables }));
    await expect(
      importData(
        db,
        bad({ day: [{ date: '2026-12-01', updated_at: 1, 'wake) VALUES (1); DROP TABLE day; --': 'x' }] }),
      ),
    ).rejects.toMatchObject({ code: 'bad_rows' });
    await expect(
      importData(
        db,
        bad({
          day: [{ date: '2026-12-01', wake: 'سيُلغى', updated_at: 1 }],
          evidence: [{ habit_id: 'missing', date: '2026-12-01', count: 1, updated_at: 1 }],
        }),
      ),
    ).rejects.toMatchObject({ code: 'bad_rows' });
    expect(await repos.days.get('2026-12-01')).toBeNull();
    expect((await repos.days.get('2026-12-05'))?.wake).toBe('باقٍ');
  });
});
