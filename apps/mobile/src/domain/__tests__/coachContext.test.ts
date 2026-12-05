import { buildContext, parseIfThen, parseLines, type NotebookSnapshot } from '../coachContext';
import type { DayContent } from '../insight';

const day = (date: string, over: Partial<DayContent> = {}): DayContent => ({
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
  ...over,
});

const snap = (over: Partial<NotebookSnapshot> = {}): NotebookSnapshot => ({
  days: [],
  evidence: {},
  captures: {},
  habits: [],
  affirmations: [],
  ...over,
});

describe('coach context (prototype ctx)', () => {
  it('is empty with nothing written', () => {
    expect(buildContext(snap(), 3)).toBe('');
  });

  it('lists habits, affirmations and the last n days with content, oldest first', () => {
    const s = snap({
      habits: [{ cue: 'قهوة', action: 'أقرأ' }],
      affirmations: ['أنا هادئ', 'أبدأ بالأصعب'],
      days: [
        day('2026-12-01', { wish: 'قديم' }),
        day('2026-12-03', { wish: 'أمنية', obstacle: 'الهاتف', writing: 'x'.repeat(2000), question: 'كيف؟' }),
        day('2026-12-04', { wake: '   ' }),
        day('2026-12-05', { dream: 'بحر' }),
      ],
      captures: { '2026-12-05': ['فكرة', 'أخرى'] },
    });
    const lines = buildContext(s, 2).split('\n');
    expect(lines[0]).toBe('العادات: إذا قهوة فسوف أقرأ');
    expect(lines[1]).toBe('التوكيدات: أنا هادئ | أبدأ بالأصعب');
    expect(lines[2].startsWith('يوم 2026-12-03: أمنية: أمنية / عقبة: الهاتف / كتابة حرة: x')).toBe(true);
    expect(lines[2]).toContain('x'.repeat(1500) + ' / سؤال النوم: كيف؟');
    expect(lines[2]).not.toContain('x'.repeat(1501));
    expect(lines[3]).toBe('يوم 2026-12-05: التقاطات: فكرة؛ أخرى / حلم يقظة: بحر');
    expect(lines).toHaveLength(4);
  });

  it('counts an evidence-only day', () => {
    expect(buildContext(snap({ evidence: { '2026-12-05': 2 } }), 1)).toBe('يوم 2026-12-05: ');
  });
});

describe('parsing suggestions', () => {
  it('cleans numbered and bulleted lines and keeps at most 8', () => {
    expect(parseLines('1. أول سطر هنا\n٢) ثاني سطر\n- • ثالث سطر\nقص\n\n')).toEqual([
      'أول سطر هنا',
      'ثاني سطر',
      'ثالث سطر',
    ]);
    expect(parseLines(Array.from({ length: 10 }, (_, i) => `سطر رقم ${i}`).join('\n'))).toHaveLength(8);
  });

  it('reads the if-then plan', () => {
    expect(parseIfThen('إذا: فتحت الهاتف\nفسوف: أضعه في الدرج')).toEqual({
      cue: 'فتحت الهاتف',
      action: 'أضعه في الدرج',
    });
    expect(parseIfThen('إذا ： تعبت\nفسوف：أمشي')).toEqual({ cue: 'تعبت', action: 'أمشي' });
    expect(parseIfThen('لا أعرف')).toBeNull();
  });
});
