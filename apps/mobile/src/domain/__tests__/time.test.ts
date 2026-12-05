import {
  addDays,
  calendarKey,
  dateFromKey,
  dayKeyFor,
  isDayKey,
  lastDayKeys,
  parsePhase,
  phaseFor,
} from '../time';

const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi);

describe('P0 dayKeyFor: a day ends at 04:00', () => {
  it('counts 03:59 as the previous day and 04:00 as the new day', () => {
    expect(dayKeyFor(at(2026, 12, 6, 3, 59))).toBe('2026-12-05');
    expect(dayKeyFor(at(2026, 12, 6, 4, 0))).toBe('2026-12-06');
  });

  it('keeps late evening and just-after-midnight on the same day', () => {
    expect(dayKeyFor(at(2026, 12, 5, 23, 30))).toBe('2026-12-05');
    expect(dayKeyFor(at(2026, 12, 6, 0, 0))).toBe('2026-12-05');
    expect(dayKeyFor(at(2026, 12, 6, 2, 30))).toBe('2026-12-05');
  });

  it('rolls back across month and year boundaries', () => {
    expect(dayKeyFor(at(2027, 1, 1, 1, 0))).toBe('2026-12-31');
    expect(dayKeyFor(at(2026, 3, 1, 3, 0))).toBe('2026-02-28');
    expect(dayKeyFor(at(2028, 3, 1, 3, 0))).toBe('2028-02-29');
  });

  it('is not thrown off by daylight-saving changes (zone pinned in jest.setup.js)', () => {
    // US spring forward 8 Mar 2026 (02:00 → 03:00) and fall back 1 Nov 2026.
    expect(dayKeyFor(at(2026, 3, 8, 3, 30))).toBe('2026-03-07');
    expect(dayKeyFor(at(2026, 3, 8, 4, 0))).toBe('2026-03-08');
    expect(dayKeyFor(at(2026, 11, 1, 1, 30))).toBe('2026-10-31');
    expect(dayKeyFor(at(2026, 11, 1, 4, 0))).toBe('2026-11-01');
  });

  it('accepts another rollover hour and rejects invalid ones', () => {
    expect(dayKeyFor(at(2026, 12, 6, 0, 30), 0)).toBe('2026-12-06');
    expect(dayKeyFor(at(2026, 12, 6, 5, 0), 6)).toBe('2026-12-05');
    expect(() => dayKeyFor(new Date(), 24)).toThrow(RangeError);
    expect(() => dayKeyFor(new Date(), 3.5)).toThrow(RangeError);
  });
});

describe('P0 phaseFor: morning 04–12, day 12–18, evening otherwise', () => {
  it.each([
    [0, 0, 'evening'],
    [3, 59, 'evening'],
    [4, 0, 'morning'],
    [11, 59, 'morning'],
    [12, 0, 'day'],
    [17, 59, 'day'],
    [18, 0, 'evening'],
    [23, 59, 'evening'],
  ] as const)('%i:%i is %s', (h, m, phase) => {
    expect(phaseFor(at(2026, 12, 5, h, m))).toBe(phase);
  });
});

describe('P0 day keys', () => {
  it('validates keys, including impossible dates', () => {
    expect(isDayKey('2026-12-05')).toBe(true);
    expect(isDayKey('2026-02-30')).toBe(false);
    expect(isDayKey('2026-1-5')).toBe(false);
    expect(isDayKey(20261205)).toBe(false);
  });

  it('round-trips through dates and adds days across months', () => {
    expect(calendarKey(dateFromKey('2026-12-05'))).toBe('2026-12-05');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(() => dateFromKey('nope')).toThrow(RangeError);
  });

  it('lists the last n days oldest first', () => {
    expect(lastDayKeys('2026-12-02', 3)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02']);
  });

  it('parses the ?phase= param with a fallback', () => {
    expect(parsePhase('evening', 'morning')).toBe('evening');
    expect(parsePhase('night', 'morning')).toBe('morning');
    expect(parsePhase(undefined, 'day')).toBe('day');
    expect(parsePhase(['day'], 'morning')).toBe('morning');
  });
});
