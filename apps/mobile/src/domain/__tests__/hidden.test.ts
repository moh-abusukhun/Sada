import { FLASH_MIN_GAP_MS, firstFlashDelay, hiddenAudioGain, nextFlashAt, pickMessage } from '../hidden';

describe('nextFlashAt', () => {
  it('waits 15–35 s, as in the prototype', () => {
    expect(nextFlashAt(0, () => 0)).toBe(15_000);
    expect(nextFlashAt(0, () => 0.5)).toBe(25_000);
    expect(nextFlashAt(0, () => 0.9999999)).toBeLessThan(35_000);
  });

  it('keeps the 15 s floor even with a broken random source', () => {
    for (const r of [-1, -0.5, 1, 2, Number.NaN, Number.POSITIVE_INFINITY]) {
      const at = nextFlashAt(1_000, () => r);
      expect(at - 1_000).toBeGreaterThanOrEqual(FLASH_MIN_GAP_MS);
      expect(at - 1_000).toBeLessThan(35_000);
    }
  });

  it('a long run of flashes is never closer than 15 s', () => {
    let t = 0;
    for (let i = 0; i < 1_000; i++) {
      const next = nextFlashAt(t);
      expect(next - t).toBeGreaterThanOrEqual(FLASH_MIN_GAP_MS);
      t = next;
    }
  });
});

describe('firstFlashDelay', () => {
  it('shows at once the first time, and respects the floor after an earlier flash', () => {
    expect(firstFlashDelay(50_000, null)).toBe(0);
    expect(firstFlashDelay(50_000, 40_000)).toBe(5_000);
    expect(firstFlashDelay(50_000, 10_000)).toBe(0);
  });
});

describe('pickMessage', () => {
  it('picks one of the items, or null when there are none', () => {
    expect(pickMessage([], () => 0.5)).toBeNull();
    expect(pickMessage(['أ', 'ب', 'ج'], () => 0)).toBe('أ');
    expect(pickMessage(['أ', 'ب', 'ج'], () => 0.99)).toBe('ج');
    expect(pickMessage(['أ', 'ب'], () => 1)).toBe('ب');
  });
});

describe('hiddenAudioGain (F-22)', () => {
  it('sits 30 dB under the noise, and is silent without it', () => {
    expect(hiddenAudioGain(0.1)).toBeCloseTo(0.1 * 0.0316, 4);
    expect(hiddenAudioGain(0)).toBe(0);
    expect(hiddenAudioGain(Number.NaN)).toBe(0);
  });
});
