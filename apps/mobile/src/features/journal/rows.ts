import { ar } from '../../copy/ar';
import type { DayContent } from '../../domain/insight';

const has = (s: string | null | undefined): s is string => !!(s ?? '').trim();

/** F-15: the labelled rows of one day record, in the prototype's order, skipping empty ones. */
export function journalRows(d: DayContent, captures: string[]): [label: string, value: string][] {
  const r = ar.journal.rows;
  const rows: [string, string | null][] = [
    [r.wake, d.wake],
    [r.wish, d.wish],
    [r.outcome, d.outcome],
    [r.obstacle, d.obstacle],
    [r.plan, has(d.cue) ? ar.journal.plan(d.cue, d.action) : null],
    [r.incubProblem, d.incubProblem],
    [r.incubPrep, d.incubPrep],
    [r.incubBack, d.incubBack],
    [r.napQuestion, d.napQuestion],
    [r.napNote, d.napNote],
    [r.captures, captures.length ? captures.join(' · ') : null],
    [r.writing, d.writing],
    [r.dream, d.dream],
    [r.selfTalk, d.selfTalk],
    [r.question, d.question],
  ];
  return rows.filter((x): x is [string, string] => has(x[1]));
}
