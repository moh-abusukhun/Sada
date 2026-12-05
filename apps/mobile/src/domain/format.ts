import { dateFromKey, type DayKey } from './time';

/** Long Arabic date with Latin digits, e.g. "الجمعة، 5 ديسمبر" (prototype `fmtDay`). */
export function formatDayLong(key: DayKey): string {
  return new Intl.DateTimeFormat('ar-u-nu-latn', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(dateFromKey(key));
}

/** One-letter Arabic weekday for the week chart (prototype `fmtDow`). */
export function formatWeekdayNarrow(key: DayKey): string {
  return new Intl.DateTimeFormat('ar', { weekday: 'narrow' }).format(dateFromKey(key));
}
