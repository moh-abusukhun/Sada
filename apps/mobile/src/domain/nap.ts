import { MINUTE } from './timer';

/** F-07 nap lengths offered by the prototype. */
export const NAP_MINUTES = [3, 5, 8] as const;
export type NapMinutes = (typeof NAP_MINUTES)[number];

export function napEndsAt(minutes: NapMinutes, now: number): number {
  if (!NAP_MINUTES.includes(minutes)) throw new RangeError(`Nap must be 3, 5 or 8 minutes, got ${minutes}`);
  return now + minutes * MINUTE;
}

/** A nap is running while its end is in the future. */
export function napRunning(endsAt: number | null, now: number): boolean {
  return endsAt != null && endsAt > now;
}
