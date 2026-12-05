import { HABIT_TARGET_DAYS, habitMeterPercent } from '../habit';
import { BREAK_MS, incubationNext, IncubationError, PREP_MS, type IncubState } from '../incubation';
import { napEndsAt, napRunning } from '../nap';
import { isBlank, wordCount } from '../text';
import { mmss, remainingMs } from '../timer';

const idle: IncubState = { stage: 'idle', problem: null, prep: null, back: null, endsAt: null };

describe('F-06 incubation transitions', () => {
  it('needs a problem before preparing', () => {
    expect(() => incubationNext(idle, { type: 'start' }, 0)).toThrow(IncubationError);
    expect(() => incubationNext({ ...idle, problem: '  ' }, { type: 'start' }, 0)).toThrow(/no_problem/);
  });

  it('runs prep 10 min → break 10 min → back → reset', () => {
    const prep = incubationNext({ ...idle, problem: 'تسمية المشروع' }, { type: 'start' }, 1_000);
    expect(prep).toMatchObject({ stage: 'prep', endsAt: 1_000 + PREP_MS, problem: 'تسمية المشروع' });
    const brk = incubationNext({ ...prep, prep: 'ملاحظات' }, { type: 'leave' }, 5_000);
    expect(brk).toMatchObject({ stage: 'break', endsAt: 5_000 + BREAK_MS, prep: 'ملاحظات' });
    const back = incubationNext(brk, { type: 'return' }, 9_000);
    expect(back).toMatchObject({ stage: 'back', endsAt: null, problem: 'تسمية المشروع' });
    expect(incubationNext(back, { type: 'reset' }, 10_000)).toEqual(idle);
  });

  it('lets you leave early, before the prep timer ends (as in the prototype)', () => {
    const prep = incubationNext({ ...idle, problem: 'x' }, { type: 'start' }, 0);
    expect(incubationNext(prep, { type: 'leave' }, 60_000).stage).toBe('break');
  });

  it('rejects out-of-order events', () => {
    expect(() => incubationNext(idle, { type: 'leave' }, 0)).toThrow(/bad_transition/);
    expect(() => incubationNext(idle, { type: 'return' }, 0)).toThrow(/bad_transition/);
    const prep = incubationNext({ ...idle, problem: 'x' }, { type: 'start' }, 0);
    expect(() => incubationNext(prep, { type: 'start' }, 0)).toThrow(/bad_transition/);
  });
});

describe('F-07 nap timer', () => {
  it('offers 3, 5 and 8 minutes only', () => {
    expect(napEndsAt(5, 1_000)).toBe(1_000 + 5 * 60_000);
    expect(() => napEndsAt(4 as never, 0)).toThrow(RangeError);
  });

  it('is running only until it ends', () => {
    expect(napRunning(null, 0)).toBe(false);
    expect(napRunning(10, 9)).toBe(true);
    expect(napRunning(10, 10)).toBe(false);
  });
});

describe('P1 timers', () => {
  it('counts down and never goes negative', () => {
    expect(remainingMs(10_000, 4_000)).toBe(6_000);
    expect(remainingMs(10_000, 12_000)).toBe(0);
    expect(remainingMs(null, 0)).toBe(0);
  });

  it('formats MM:SS, rounding seconds up like the prototype', () => {
    expect(mmss(600_000)).toBe('10:00');
    expect(mmss(599_001)).toBe('10:00');
    expect(mmss(59_000)).toBe('00:59');
    expect(mmss(1)).toBe('00:01');
    expect(mmss(0)).toBe('00:00');
    expect(mmss(-5)).toBe('00:00');
  });
});

describe('F-10 word count', () => {
  it('splits on any whitespace', () => {
    expect(wordCount('')).toBe(0);
    expect(wordCount(null)).toBe(0);
    expect(wordCount('  كتبت   اليوم\nعن العمل ')).toBe(4);
    expect(isBlank(' \n')).toBe(true);
  });
});

describe('F-05 habit meter', () => {
  it('fills towards about 66 days and caps at 100 %', () => {
    expect(HABIT_TARGET_DAYS).toBe(66);
    expect(habitMeterPercent(0)).toBe(0);
    expect(habitMeterPercent(33)).toBe(50);
    expect(habitMeterPercent(100)).toBe(100);
  });
});
