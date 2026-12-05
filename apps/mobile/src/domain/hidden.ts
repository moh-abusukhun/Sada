/**
 * Visual hidden messages (F-21), prototype `subTick`: one random affirmation,
 * then the next one 15–35 s later. The 15 s floor holds whatever `rand` returns.
 */
export const FLASH_MIN_GAP_MS = 15_000;
export const FLASH_SPREAD_MS = 20_000;
/** Prototype CSS: `.sub.flash{opacity:.32}`, `.sub.amb{opacity:.07}` (reduced motion). */
export const FLASH_OPACITY = 0.32;
export const STATIC_OPACITY = 0.07;
/** The flash lasts this many animation frames. */
export const FLASH_FRAMES = 3;

function unit(rand: () => number): number {
  const r = rand();
  return Number.isFinite(r) ? Math.min(0.999999, Math.max(0, r)) : 0;
}

/** When the next message may appear after one shown at `now`. */
export function nextFlashAt(now: number, rand: () => number = Math.random): number {
  return now + FLASH_MIN_GAP_MS + Math.floor(unit(rand) * FLASH_SPREAD_MS);
}

/** Delay before the first message of a run, keeping the floor after the previous one. */
export function firstFlashDelay(now: number, lastShownAt: number | null): number {
  if (lastShownAt == null) return 0;
  return Math.max(0, lastShownAt + FLASH_MIN_GAP_MS - now);
}

export function pickMessage<T>(items: readonly T[], rand: () => number = Math.random): T | null {
  if (!items.length) return null;
  return items[Math.floor(unit(rand) * items.length)] ?? null;
}

/**
 * Audio hidden messages (F-22): your affirmations in your voice, far below the
 * brown noise. ⚠️ Guess (ARCHITECTURE §7): −30 dB relative to the noise.
 */
export const HIDDEN_AUDIO_DB = -30;
/** ⚠️ Guess: a pause between clips. */
export const HIDDEN_AUDIO_GAP_MS = 2_000;

export function hiddenAudioGain(noiseGain: number): number {
  if (!Number.isFinite(noiseGain) || noiseGain <= 0) return 0;
  return noiseGain * Math.pow(10, HIDDEN_AUDIO_DB / 20);
}
