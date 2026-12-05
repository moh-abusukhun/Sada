import { hasContent, type DayContent } from './insight';
import type { DayKey } from './time';

export interface NotebookSnapshot {
  days: DayContent[];
  evidence: Record<DayKey, number>;
  captures: Record<DayKey, string[]>;
  habits: { cue: string; action: string }[];
  affirmations: string[];
}

const has = (s: string | null | undefined): s is string => !!(s ?? '').trim();

/**
 * PROTOTYPE `ctx(n)`: habits, affirmations and the last `n` days with content,
 * as plain lines for the coach. Free writing is cut to 1,500 characters.
 * Sent only when you allow it (coach switch) or tap a button that says so.
 */
export function buildContext(s: NotebookSnapshot, n: number): string {
  const byDate = new Map(s.days.map((d) => [d.date, d]));
  const keys = [...new Set([...byDate.keys(), ...Object.keys(s.evidence), ...Object.keys(s.captures)])]
    .filter((k) => hasContent(byDate.get(k), s.evidence[k] ?? 0, (s.captures[k] ?? []).length))
    .sort()
    .slice(-n);
  const L: string[] = [];
  if (s.habits.length) L.push('العادات: ' + s.habits.map((h) => `إذا ${h.cue} فسوف ${h.action}`).join(' | '));
  if (s.affirmations.length) L.push('التوكيدات: ' + s.affirmations.join(' | '));
  for (const k of keys) {
    const d = byDate.get(k);
    const caps = s.captures[k] ?? [];
    const parts = [
      has(d?.wish) && 'أمنية: ' + d.wish,
      has(d?.obstacle) && 'عقبة: ' + d.obstacle,
      has(d?.wake) && 'جواب الصباح: ' + d.wake,
      has(d?.writing) && 'كتابة حرة: ' + d.writing.slice(0, 1500),
      caps.length > 0 && 'التقاطات: ' + caps.join('؛ '),
      has(d?.dream) && 'حلم يقظة: ' + d.dream,
      has(d?.question) && 'سؤال النوم: ' + d.question,
    ].filter(Boolean);
    L.push(`يوم ${k}: ` + parts.join(' / '));
  }
  return L.join('\n');
}

/** PROTOTYPE `parseLines`: drop numbering and bullets, keep lines longer than 3 characters, at most 8. */
export function parseLines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((x) => x.replace(/^[\s\d٠-٩\-*•.)•:]+/, '').trim())
    .filter((x) => x.length > 3)
    .slice(0, 8);
}

/** PROTOTYPE `aiPlan`: reads "إذا: …" and "فسوف: …" lines. */
export function parseIfThen(text: string): { cue: string; action: string } | null {
  const a = text.match(/إذا\s*[:：]\s*(.+)/);
  const b = text.match(/فسوف\s*[:：]\s*(.+)/);
  return a && b ? { cue: a[1].trim(), action: b[1].trim() } : null;
}
