import { createRepositories } from '..';
import { openTestDb, testDeps } from '../../test/testDb';
import { SETTINGS } from '../settingsRepo';

async function setup() {
  const db = await openTestDb();
  const deps = testDeps();
  return { db, deps, repos: createRepositories(db, deps) };
}

describe('P0 dayRepo', () => {
  it('returns null for a day never written', async () => {
    const { repos } = await setup();
    expect(await repos.days.get('2026-12-05')).toBeNull();
  });

  it('patches only the given fields and keeps the rest', async () => {
    const { repos, deps } = await setup();
    await repos.days.patch('2026-12-05', { wake: 'حلمت بالبحر', vizDone: true });
    deps.tick(5);
    const d = await repos.days.patch('2026-12-05', { question: 'ما الخطوة التالية؟' });
    expect(d).toMatchObject({
      date: '2026-12-05',
      wake: 'حلمت بالبحر',
      question: 'ما الخطوة التالية؟',
      selfTalk: null,
      vizDone: true,
      affDone: false,
      incubStage: 'idle',
      updatedAt: 1_005,
    });
  });

  it('maps camelCase fields to snake_case columns', async () => {
    const { repos, db } = await setup();
    await repos.days.patch('2026-12-05', { selfTalk: 'أنت قادر', incubStage: 'prep', napEndsAt: 42 });
    expect(await db.getFirstAsync('SELECT self_talk, incub_stage, nap_ends_at FROM day', [])).toEqual({
      self_talk: 'أنت قادر',
      incub_stage: 'prep',
      nap_ends_at: 42,
    });
  });

  it('rejects invalid keys and invalid incubation stages', async () => {
    const { repos } = await setup();
    await expect(repos.days.patch('2026-13-01', { wake: 'x' })).rejects.toThrow(RangeError);
    await expect(repos.days.patch('2026-12-05', { incubStage: 'nap' as never })).rejects.toThrow();
  });

  it('lists a range oldest first', async () => {
    const { repos } = await setup();
    for (const k of ['2026-12-03', '2026-12-01', '2026-12-02', '2026-12-09']) await repos.days.patch(k, { wake: k });
    expect((await repos.days.listRange('2026-12-01', '2026-12-03')).map((d) => d.date)).toEqual([
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
    ]);
    expect(await repos.days.listAll()).toHaveLength(4);
  });
});

describe('P0 habitRepo and evidenceRepo', () => {
  it('creates, lists, archives and soft-deletes habits', async () => {
    const { repos } = await setup();
    const h = await repos.habits.create({ cue: ' شربت قهوتي ', action: 'أكتب سطرًا', createdDate: '2026-12-05' });
    expect(h).toMatchObject({ id: 'id-1', cue: 'شربت قهوتي', archived: false });
    await repos.habits.create({ cue: 'a', action: 'b', createdDate: '2026-12-05' });
    await repos.habits.setArchived('id-2', true);
    expect((await repos.habits.listActive()).map((x) => x.id)).toEqual(['id-1']);
    await repos.habits.softDelete('id-1');
    expect(await repos.habits.listActive()).toEqual([]);
    expect(await repos.habits.get('id-1')).toBeNull();
    await expect(repos.habits.create({ cue: ' ', action: 'x', createdDate: '2026-12-05' })).rejects.toThrow();
  });

  it('counts evidence, never below zero', async () => {
    const { repos } = await setup();
    const h = await repos.habits.create({ cue: 'a', action: 'b', createdDate: '2026-12-01' });
    expect(await repos.evidence.add(h.id, '2026-12-01', 1)).toBe(1);
    expect(await repos.evidence.add(h.id, '2026-12-01', 1)).toBe(2);
    expect(await repos.evidence.add(h.id, '2026-12-01', -5)).toBe(0);
    expect(await repos.evidence.add(h.id, '2026-12-02', -1)).toBe(0);
  });

  it('counts days performed and totals per day, ignoring deleted habits', async () => {
    const { repos } = await setup();
    const a = await repos.habits.create({ cue: 'a', action: 'a', createdDate: '2026-12-01' });
    const b = await repos.habits.create({ cue: 'b', action: 'b', createdDate: '2026-12-01' });
    await repos.evidence.add(a.id, '2026-12-01', 2);
    await repos.evidence.add(a.id, '2026-12-02', 1);
    await repos.evidence.add(a.id, '2026-12-03', 1);
    await repos.evidence.add(a.id, '2026-12-03', -1);
    await repos.evidence.add(b.id, '2026-12-01', 3);
    expect(await repos.evidence.daysPerformed(a.id)).toBe(2);
    expect(await repos.evidence.totalsByDate('2026-12-01', '2026-12-03')).toEqual({
      '2026-12-01': 5,
      '2026-12-02': 1,
      '2026-12-03': 0,
    });
    await repos.habits.softDelete(b.id);
    expect((await repos.evidence.totalsByDate('2026-12-01', '2026-12-01'))['2026-12-01']).toBe(2);
  });

  it('enforces the habit foreign key', async () => {
    const { repos } = await setup();
    await expect(repos.evidence.add('missing', '2026-12-01', 1)).rejects.toThrow(/FOREIGN KEY/);
  });
});

describe('P0 captureRepo, hunchRepo, affirmationRepo, insightRepo, counterRepo', () => {
  it('adds and lists captures per day', async () => {
    const { repos, deps } = await setup();
    await repos.captures.add('2026-12-05', 'فكرة أولى');
    deps.tick();
    const second = await repos.captures.add('2026-12-05', 'فكرة ثانية');
    await repos.captures.add('2026-12-06', 'غدًا');
    await repos.captures.softDelete(second.id);
    expect((await repos.captures.listForDate('2026-12-05')).map((c) => c.text)).toEqual(['فكرة أولى']);
    await expect(repos.captures.add('2026-12-05', '  ')).rejects.toThrow();
  });

  it('logs hunches with confidence 50–100 in tens and resolves them', async () => {
    const { repos } = await setup();
    const h = await repos.hunches.add({ text: 'سيتصل اليوم', confidence: 70, createdDate: '2026-12-05' });
    await expect(repos.hunches.add({ text: 'x', confidence: 75, createdDate: '2026-12-05' })).rejects.toThrow(
      RangeError,
    );
    await expect(repos.hunches.add({ text: 'x', confidence: 40, createdDate: '2026-12-05' })).rejects.toThrow(
      RangeError,
    );
    expect(await repos.hunches.listOpen()).toHaveLength(1);
    await repos.hunches.resolve(h.id, 'hit', '2026-12-06');
    expect(await repos.hunches.listOpen()).toEqual([]);
    expect((await repos.hunches.listAll())[0]).toMatchObject({ result: 'hit', resolvedDate: '2026-12-06' });
  });

  it('keeps affirmations in insertion order', async () => {
    const { repos } = await setup();
    await repos.affirmations.add('أنا أتعلم كل يوم');
    const b = await repos.affirmations.add('أنا هادئ');
    await repos.affirmations.add('أنا أبدأ');
    await repos.affirmations.softDelete(b.id);
    const list = await repos.affirmations.list();
    expect(list.map((a) => a.text)).toEqual(['أنا أتعلم كل يوم', 'أنا أبدأ']);
    expect(list.map((a) => a.sort)).toEqual([0, 2]);
  });

  it('returns the latest insight', async () => {
    const { repos, deps } = await setup();
    expect(await repos.insights.latest()).toBeNull();
    await repos.insights.add('قديم', '2026-12-01');
    deps.tick();
    await repos.insights.add('جديد', '2026-12-05');
    expect(await repos.insights.latest()).toMatchObject({ text: 'جديد', createdDate: '2026-12-05' });
  });

  it('increments daily counters', async () => {
    const { repos } = await setup();
    expect(await repos.counters.get('hidden_visual', '2026-12-05')).toBe(0);
    await repos.counters.increment('hidden_visual', '2026-12-05');
    expect(await repos.counters.increment('hidden_visual', '2026-12-05', 2)).toBe(3);
    expect(await repos.counters.get('hidden_visual', '2026-12-06')).toBe(0);
  });
});

describe('P0 settingsRepo', () => {
  it('returns defaults, including the 04:00 rollover', async () => {
    const { repos } = await setup();
    expect(await repos.settings.get('rollover_hour')).toBe(4);
    expect(await repos.settings.get('sound')).toEqual(SETTINGS.sound.default);
  });

  it('stores validated values and rejects invalid ones', async () => {
    const { repos } = await setup();
    await repos.settings.set('name', 'محمد');
    await repos.settings.set('morning_reminder', { on: true, time: '06:45' });
    expect(await repos.settings.get('name')).toBe('محمد');
    expect(await repos.settings.get('morning_reminder')).toEqual({ on: true, time: '06:45' });
    await expect(repos.settings.set('morning_reminder', { on: true, time: '25:00' })).rejects.toThrow();
    await expect(
      repos.settings.set('sound', { ...SETTINGS.sound.default, sleepOffMin: 90 } as never),
    ).rejects.toThrow();
  });

  it('falls back to the default when a stored value is corrupt', async () => {
    const { repos, db } = await setup();
    await db.runAsync("INSERT INTO settings (key, value, updated_at) VALUES ('app_lock', 'not json', 1)", []);
    await db.runAsync("INSERT INTO settings (key, value, updated_at) VALUES ('rollover_hour', '99', 1)", []);
    expect(await repos.settings.get('app_lock')).toBe(false);
    expect(await repos.settings.get('rollover_hour')).toBe(4);
  });
});

describe('F-01 previous question', () => {
  it('finds the latest earlier non-empty question', async () => {
    const { repos } = await setup();
    expect(await repos.days.previousQuestion('2026-12-05')).toBeNull();
    await repos.days.patch('2026-12-01', { question: 'قديم' });
    await repos.days.patch('2026-12-03', { question: 'ما الذي يعيقني؟' });
    await repos.days.patch('2026-12-04', { question: '   ', wake: 'x' });
    await repos.days.patch('2026-12-05', { question: 'سؤال اليوم' });
    expect(await repos.days.previousQuestion('2026-12-05')).toEqual({
      date: '2026-12-03',
      question: 'ما الذي يعيقني؟',
    });
    expect(await repos.days.previousQuestion('2026-12-06')).toEqual({ date: '2026-12-05', question: 'سؤال اليوم' });
  });
});

describe('Phase 2 aggregate reads', () => {
  it('totals evidence per day for live habits only', async () => {
    const { repos } = await setup();
    const a = await repos.habits.create({ cue: 'a', action: 'a', createdDate: '2026-12-01' });
    const b = await repos.habits.create({ cue: 'b', action: 'b', createdDate: '2026-12-01' });
    await repos.evidence.add(a.id, '2026-12-04', 2);
    await repos.evidence.add(b.id, '2026-12-04', 1);
    await repos.evidence.add(b.id, '2026-12-05', 3);
    expect(await repos.evidence.totalsAll()).toEqual({ '2026-12-04': 3, '2026-12-05': 3 });
    await repos.habits.softDelete(b.id);
    expect(await repos.evidence.totalsAll()).toEqual({ '2026-12-04': 2 });
  });

  it('lists all live captures oldest first', async () => {
    const { repos } = await setup();
    await repos.captures.add('2026-12-05', 'ثانية');
    const first = await repos.captures.add('2026-12-01', 'أولى');
    await repos.captures.add('2026-12-03', 'محذوفة').then((c) => repos.captures.softDelete(c.id));
    expect((await repos.captures.listAll()).map((c) => c.text)).toEqual(['أولى', 'ثانية']);
    expect(first.date).toBe('2026-12-01');
  });
});
