import {
  SLEEP_OFF_MAX_MIN,
  SOUND_CEILING,
  clampSleepOff,
  loopName,
  sleepOffAt,
  soundGain,
} from '../sound';
import { MINUTE } from '../timer';

describe('soundGain (prototype ceilings)', () => {
  it('is silent when off', () => {
    expect(soundGain('off', 100)).toBe(0);
  });

  it('scales the slider by 0.10 for beats and 0.20 for noise', () => {
    expect(soundGain('beat', 50)).toBeCloseTo(0.05);
    expect(soundGain('noise', 50)).toBeCloseTo(0.1);
    expect(soundGain('beat', 100)).toBeCloseTo(SOUND_CEILING.beat);
    expect(soundGain('noise', 100)).toBeCloseTo(SOUND_CEILING.noise);
  });

  it('never goes above the ceiling, whatever the slider says', () => {
    for (const v of [-50, 0, 37, 100, 150, 1e9, Number.NaN]) {
      expect(soundGain('beat', v)).toBeLessThanOrEqual(0.1);
      expect(soundGain('noise', v)).toBeLessThanOrEqual(0.2);
      expect(soundGain('beat', v)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('sleep-off timer', () => {
  it('defaults to 20 minutes and never exceeds 60', () => {
    expect(clampSleepOff(Number.NaN)).toBe(20);
    expect(clampSleepOff(0)).toBe(1);
    expect(clampSleepOff(90)).toBe(SLEEP_OFF_MAX_MIN);
    expect(sleepOffAt(1_000, 500)).toBe(1_000 + 60 * MINUTE);
    expect(sleepOffAt(1_000, 20)).toBe(1_000 + 20 * MINUTE);
  });
});

describe('loopName', () => {
  it('names the bundled loops', () => {
    expect(loopName('beat', 6, 200)).toBe('beat-6-200');
    expect(loopName('beat', 10, 528)).toBe('beat-10-528');
    expect(loopName('noise', 6, 432)).toBe('noise');
  });
});
