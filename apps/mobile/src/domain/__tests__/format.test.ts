import { formatDayLong } from '../format';

describe('P0 formatDayLong', () => {
  it('formats in Arabic with Latin digits, like the prototype', () => {
    const s = formatDayLong('2026-12-05');
    expect(s).toContain('5');
    expect(s).toContain('ديسمبر');
    expect(s).toContain('السبت');
    expect(s).not.toMatch(/[٠-٩]/);
  });
});
