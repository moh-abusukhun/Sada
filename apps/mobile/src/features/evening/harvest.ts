import { ar } from '../../copy/ar';
import { isBlank } from '../../domain/text';

/** F-13: the lines of حصاد اليوم, in the prototype's order and conditions. */
export function harvestLines(input: {
  wish: string | null;
  evidenceTotal: number;
  capturesCount: number;
  incubBack: string | null;
}): string[] {
  const h = ar.evening.harvest;
  const out: string[] = [];
  if (!isBlank(input.wish)) out.push(h.wish(input.wish!));
  out.push(h.evidence(input.evidenceTotal));
  if (input.capturesCount > 0) out.push(h.captures(input.capturesCount));
  if (!isBlank(input.incubBack)) out.push(h.back(input.incubBack!));
  return out;
}
