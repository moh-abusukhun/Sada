#!/usr/bin/env node
/**
 * Generates assets/audio/beep.wav: the prototype's timer beep (three 528 Hz
 * tones at 0, 0.4 and 0.8 s, each 0.3 s with a fast exponential attack and
 * decay, peak gain 0.25). React Native has no Web Audio, so it is rendered
 * once to a file. Run: node scripts/gen-beep.mjs
 */
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 22050;
const DURATION = 1.15;
const n = Math.round(RATE * DURATION);
const samples = new Float32Array(n);
for (const start of [0, 0.4, 0.8]) {
  for (let i = 0; i < Math.round(0.32 * RATE); i++) {
    const t = i / RATE;
    // 0.0001 → 0.25 over 30 ms, then back to 0.0001 by 300 ms (exponential ramps).
    const g =
      t < 0.03
        ? 0.0001 * Math.pow(0.25 / 0.0001, t / 0.03)
        : t < 0.3
          ? 0.25 * Math.pow(0.0001 / 0.25, (t - 0.03) / 0.27)
          : 0;
    const idx = Math.round(start * RATE) + i;
    if (idx < n) samples[idx] += g * Math.sin(2 * Math.PI * 528 * t);
  }
}
const data = Buffer.alloc(n * 2);
for (let i = 0; i < n; i++) data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), i * 2);
const header = Buffer.alloc(44);
header.write('RIFF', 0);
header.writeUInt32LE(36 + data.length, 4);
header.write('WAVE', 8);
header.write('fmt ', 12);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20); // PCM
header.writeUInt16LE(1, 22); // mono
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 2, 28);
header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(data.length, 40);
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'audio', 'beep.wav');
writeFileSync(out, Buffer.concat([header, data]));
console.log(`Wrote ${out}`);
