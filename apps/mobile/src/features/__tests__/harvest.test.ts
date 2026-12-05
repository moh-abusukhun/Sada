import { harvestLines } from '../evening/harvest';

describe('F-13 harvest lines', () => {
  it('always shows the evidence count and adds the rest only when present', () => {
    expect(harvestLines({ wish: null, evidenceTotal: 0, capturesCount: 0, incubBack: null })).toEqual([
      'الأدلة المسجلة: 0',
    ]);
    expect(harvestLines({ wish: 'التقرير', evidenceTotal: 3, capturesCount: 2, incubBack: 'فكرة جديدة' })).toEqual([
      'أمنية اليوم: التقرير',
      'الأدلة المسجلة: 3',
      'الالتقاطات: 2',
      'ما ظهر بعد الترك: فكرة جديدة',
    ]);
  });
});
