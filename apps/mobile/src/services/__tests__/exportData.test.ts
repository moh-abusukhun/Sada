import { createRepositories } from '../../repositories';
import { openTestDb, testDeps } from '../../test/testDb';
import { buildExport, EXPORT_TABLES, exportFileName } from '../exportData';

describe('F-23 export', () => {
  it('contains every user table with rows as stored, including tombstones', async () => {
    const db = await openTestDb();
    const repos = createRepositories(db, testDeps());
    await repos.days.patch('2026-12-05', { wake: 'بحر', question: 'ماذا بعد؟' });
    const h = await repos.habits.create({ cue: 'a', action: 'b', createdDate: '2026-12-05' });
    await repos.evidence.add(h.id, '2026-12-05', 2);
    const c = await repos.captures.add('2026-12-05', 'فكرة');
    await repos.captures.softDelete(c.id);
    await repos.settings.set('name', 'محمد');
    await db.runAsync("INSERT INTO audio_cache (key, path, created_at) VALUES ('k', '/x.mp3', 1)", []);

    const e = await buildExport(db, new Date('2026-12-05T10:00:00Z'));
    expect(e).toMatchObject({
      format: 'sada-export',
      version: 1,
      schema_version: 1,
      exported_at: '2026-12-05T10:00:00.000Z',
    });
    expect(Object.keys(e.tables).sort()).toEqual([...EXPORT_TABLES].sort());
    expect(e.tables.day[0]).toMatchObject({ date: '2026-12-05', wake: 'بحر', question: 'ماذا بعد؟' });
    expect(e.tables.evidence[0]).toMatchObject({ habit_id: h.id, count: 2 });
    expect(e.tables.capture[0]).toMatchObject({ text: 'فكرة' });
    expect(e.tables.capture[0].deleted_at).not.toBeNull();
    expect(e.tables.settings[0]).toMatchObject({ key: 'name', value: '"محمد"' });
    expect('audio_cache' in e.tables).toBe(false);
    expect(JSON.parse(JSON.stringify(e))).toEqual(e);
  });

  it('names the file by day', () => {
    expect(exportFileName('2026-12-05')).toBe('sada-2026-12-05.json');
  });
});
