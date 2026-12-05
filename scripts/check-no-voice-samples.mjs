#!/usr/bin/env node
/**
 * The repository is public. The owner's voice recordings must never be
 * committed. Fails if a tracked file is under voice-samples/ or is a recording
 * outside the app's generated audio folder.
 */
import { execFileSync } from 'node:child_process';

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean);
const RECORDING = /\.(mp4|m4a|aac|wav|aif|aiff|caf|flac|ogg|opus|webm|mp3|zip)$/i;
const ALLOWED_AUDIO_DIR = /^apps\/mobile\/assets\/audio\//; // generated session loops (Phase 5)

const bad = files.filter(
  (f) => /(^|\/)voice-samples\//i.test(f) || (RECORDING.test(f) && !ALLOWED_AUDIO_DIR.test(f)),
);
if (bad.length) {
  console.error('These files look like voice recordings and must not be committed:\n- ' + bad.join('\n- '));
  process.exit(1);
}
console.log(`No voice recordings tracked (${files.length} files checked).`);
