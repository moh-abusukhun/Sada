#!/usr/bin/env node
/**
 * Generates the session-sound loops (F-19, decision 0006) into assets/audio/:
 *
 *   beat-{6|10}-{200|432|528}.wav  stereo binaural beat: carrier in the left ear,
 *                                  carrier + beat in the right (prototype: two
 *                                  oscillators into a channel merger)
 *   noise.wav                      mono brown noise (prototype: leaky random walk
 *                                  `last = (last + 0.02 * white) / 1.02`, × 3.5)
 *
 * Files are rendered at full scale; the app applies the prototype's ceilings at
 * playback (slider × 0.10 for beats, × 0.20 for noise, src/domain/sound.ts).
 *
 * Every frequency used is a whole number of hertz, so a loop of whole seconds
 * ends exactly where it starts (no click at the seam). The noise loop is made
 * seamless with a short equal-power crossfade. A fixed seed keeps the output
 * byte-for-byte reproducible. 11,025 Hz is plenty for tones under 540 Hz and
 * for brown noise, and keeps the seven files under 3 MB together.
 *
 * Run: node scripts/gen-audio.mjs
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RATE = 11025;
export const LOOP_SECONDS = 10;
export const BEATS = [6, 10];
export const CARRIERS = [200, 432, 528];
const PEAK = 0.98;
const FADE_SECONDS = 0.5;

/** Small deterministic PRNG (mulberry32). */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 16-bit PCM WAV from one Float32Array per channel (all the same length). */
export function wav(channels) {
  const n = channels[0].length;
  const ch = channels.length;
  const data = Buffer.alloc(n * ch * 2);
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < ch; c++) {
      const v = Math.max(-1, Math.min(1, channels[c][i]));
      data.writeInt16LE(Math.round(v * 32767), (i * ch + c) * 2);
    }
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(ch, 22);
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * ch * 2, 28);
  h.writeUInt16LE(ch * 2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
}

export function tone(freq, seconds = LOOP_SECONDS) {
  const n = RATE * seconds;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = PEAK * Math.sin((2 * Math.PI * freq * i) / RATE);
  return out;
}

export function brownNoise(seconds = LOOP_SECONDS, seed = 0x5ada) {
  const n = RATE * seconds;
  const fade = Math.round(RATE * FADE_SECONDS);
  const rand = rng(seed);
  const raw = new Float32Array(n + fade);
  let last = 0;
  for (let i = 0; i < raw.length; i++) {
    last = (last + 0.02 * (rand() * 2 - 1)) / 1.02;
    raw[i] = last * 3.5;
  }
  // Seamless loop: the start fades in while the tail past `n` fades out.
  const out = raw.slice(0, n);
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    out[i] = raw[i] * Math.sin((t * Math.PI) / 2) + raw[n + i] * Math.cos((t * Math.PI) / 2);
  }
  // Remove DC and normalise to the same peak as the tones.
  const mean = out.reduce((s, v) => s + v, 0) / n;
  let peak = 0;
  for (let i = 0; i < n; i++) {
    out[i] -= mean;
    peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < n; i++) out[i] = (out[i] / peak) * PEAK;
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'audio');
  for (const beat of BEATS) {
    for (const carrier of CARRIERS) {
      const file = join(dir, `beat-${beat}-${carrier}.wav`);
      writeFileSync(file, wav([tone(carrier), tone(carrier + beat)]));
      console.log(`Wrote ${file}`);
    }
  }
  const file = join(dir, 'noise.wav');
  writeFileSync(file, wav([brownNoise()]));
  console.log(`Wrote ${file}`);
}
