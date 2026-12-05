import { ar } from '../../copy/ar';
import type { DayContent } from '../../domain/insight';
import { journalRows } from '../journal/rows';

const day = (over: Partial<DayContent>): DayContent => ({
  date: '2026-12-05',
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

describe('F-15 journal rows', () => {
  it('lists filled fields in the prototype order and skips blanks', () => {
    const rows = journalRows(day({ question: 'q', wake: 'w', writing: '  ', cue: 'قهوة', action: 'أقرأ' }), ['a', 'b']);
    expect(rows).toEqual([
      [ar.journal.rows.wake, 'w'],
      [ar.journal.rows.plan, 'إذا قهوة، فسوف أقرأ'],
      [ar.journal.rows.captures, 'a · b'],
      [ar.journal.rows.question, 'q'],
    ]);
  });
  it('is empty for an empty day', () => {
    expect(journalRows(day({}), [])).toEqual([]);
  });
});
