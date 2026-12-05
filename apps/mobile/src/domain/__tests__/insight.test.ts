import { calibration, eveningDone, hasContent, morningDone, weekColumns, type DayContent } from '../insight';
import { lastDayKeys } from '../time';

const blank = (date: string): DayContent => ({
  date,
  wake: null,
  wish: null,
  outcome: null,
  obstacle: null,
  cue: null,
  action: null,
  writing: null,
  dream: null,
  selfTalk: null,
  question: null,
  incubProblem: null,
  incubPrep: null,
  incubBack: null,
  napQuestion: null,
  napNote: null,
  vizDone: false,
  affDone: false,
  dreamDone: false,
});

describe('F-15/F-17 hasContent', () => {
  it('is false for a missing or whitespace-only day', () => {
    expect(hasContent(null)).toBe(false);
    expect(hasContent({ ...blank('2026-12-05'), wake: '   ' })).toBe(false);
  });
  it('counts text, finished players, evidence and captures', () => {
    expect(hasContent({ ...blank('2026-12-05'), napNote: 'x' })).toBe(true);
    expect(hasContent({ ...blank('2026-12-05'), affDone: true })).toBe(true);
    expect(hasContent(null, 2)).toBe(true);
    expect(hasContent(blank('2026-12-05'), 0, 1)).toBe(true);
  });
  it('ignores the incubation prep field alone, as the prototype does', () => {
    expect(hasContent({ ...blank('2026-12-05'), incubPrep: 'notes' })).toBe(false);
  });
});

describe('F-17 session dots', () => {
  it('morning: wake, wish, visualisation or affirmations', () => {
    expect(morningDone(undefined)).toBe(false);
    expect(morningDone({ ...blank('d'), wish: 'w' })).toBe(true);
    expect(morningDone({ ...blank('d'), vizDone: true })).toBe(true);
    expect(morningDone({ ...blank('d'), writing: 'w' })).toBe(false);
  });
  it('evening: writing, question or daydream', () => {
    expect(eveningDone({ ...blank('d'), question: 'q' })).toBe(true);
    expect(eveningDone({ ...blank('d'), dreamDone: true })).toBe(true);
    expect(eveningDone({ ...blank('d'), wake: 'w' })).toBe(false);
  });
});

describe('F-17 week columns', () => {
  const today = '2026-12-05';
  const keys = lastDayKeys(today, 7);
  it('has seven days oldest first and marks today', () => {
    const cols = weekColumns(keys, today, {}, {});
    expect(cols.map((c) => c.date)).toEqual(keys);
    expect(cols[0].date).toBe('2026-11-29');
    expect(cols.filter((c) => c.isToday).map((c) => c.date)).toEqual([today]);
  });
  it('scales bars to the busiest day (72 px) with a 3 px floor for empty days', () => {
    const cols = weekColumns(keys, today, {}, { '2026-12-05': 4, '2026-12-04': 1, '2026-11-01': 99 });
    expect(cols[6]).toMatchObject({ evidence: 4, barHeight: 72 });
    expect(cols[5]).toMatchObject({ evidence: 1, barHeight: 18 });
    expect(cols[0]).toMatchObject({ evidence: 0, barHeight: 3 });
  });
  it('sets the dots from that day', () => {
    const cols = weekColumns(keys, today, { [today]: { ...blank(today), wake: 'w', question: 'q' } }, {});
    expect(cols[6]).toMatchObject({ morning: true, evening: true });
    expect(cols[5]).toMatchObject({ morning: false, evening: false });
  });
});

describe('F-17 hunch calibration', () => {
  it('is empty until a hunch is resolved', () => {
    expect(calibration([{ confidence: 90, result: null }])).toEqual({
      resolved: 0,
      overallPct: null,
      high: { hits: 0, total: 0 },
      low: { hits: 0, total: 0 },
    });
  });
  it('splits at 80 % confidence and rounds the overall rate', () => {
    const c = calibration([
      { confidence: 80, result: 'hit' },
      { confidence: 100, result: 'miss' },
      { confidence: 70, result: 'hit' },
      { confidence: 50, result: null },
    ]);
    expect(c.resolved).toBe(3);
    expect(c.overallPct).toBe(67);
    expect(c.high).toEqual({ hits: 1, total: 2 });
    expect(c.low).toEqual({ hits: 1, total: 1 });
  });
});
