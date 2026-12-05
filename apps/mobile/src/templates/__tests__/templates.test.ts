import { dreamTemplate, EX_AFF, EX_HABITS, vizTemplate } from '..';

describe('F-03 vizTemplate', () => {
  it('weaves in the wish, obstacle and action', () => {
    const l = vizTemplate({ wish: 'كتابة التقرير', obstacle: 'الهاتف', action: 'أضعه في الدرج' });
    expect(l).toHaveLength(6);
    expect(l[1]).toContain('«كتابة التقرير»');
    expect(l[3]).toBe('الآن تظهر العقبة: «الهاتف». لاحظها كما هي.');
    expect(l[4]).toBe('شاهد نفسك تنفّذ خطتك: أضعه في الدرج.');
  });

  it('falls back to the prototype wording when the plan is empty', () => {
    const l = vizTemplate({ wish: ' ', obstacle: null });
    expect(l[1]).toContain('«مهمتك اليوم»');
    expect(l[3]).toBe('الآن تظهر عقبة تعرفها جيدًا. لاحظها كما هي.');
    expect(l[4]).toBe('شاهد نفسك تتجاوزها وتعود إلى العمل.');
  });
});

describe('F-11 dreamTemplate', () => {
  it('uses the dream, else the wish, else a default', () => {
    expect(dreamTemplate({ dream: 'بيت قرب البحر', wish: 'x' })[1]).toContain('«بيت قرب البحر»');
    expect(dreamTemplate({ dream: '', wish: 'السفر' })[1]).toContain('«السفر»');
    expect(dreamTemplate({})[1]).toContain('«ما تتمناه»');
    expect(dreamTemplate({})).toHaveLength(6);
  });
});

describe('P1 examples from the prototype', () => {
  it('has three habits and three affirmations', () => {
    expect(EX_HABITS).toHaveLength(3);
    expect(EX_AFF).toHaveLength(3);
  });
});
