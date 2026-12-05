/** Milliseconds left until `endsAt`, never negative; 0 when there is no timer. */
export function remainingMs(endsAt: number | null | undefined, now: number): number {
  return endsAt == null ? 0 : Math.max(0, endsAt - now);
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "MM:SS", rounding seconds up so 00:00 shows only at the very end (prototype `mmss`). */
export function mmss(ms: number): string {
  const s = Math.ceil(Math.max(0, ms) / 1000);
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

export const MINUTE = 60_000;
