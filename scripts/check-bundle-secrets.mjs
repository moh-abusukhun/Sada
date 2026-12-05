#!/usr/bin/env node
/**
 * Scans an exported app bundle for anything that looks like an API key. The
 * app must never contain secrets: keys live only in the proxy (Phase 4).
 * Usage: node scripts/check-bundle-secrets.mjs <export-dir>
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) {
  console.error('Usage: check-bundle-secrets.mjs <export-dir>');
  process.exit(2);
}

const PATTERNS = [
  ['Anthropic key', /sk-ant-[A-Za-z0-9_-]{16,}/],
  ['ElevenLabs / Cartesia style key', /\bsk_(car_)?[A-Za-z0-9]{24,}/],
  ['Secret variable name', /\b(ANTHROPIC_API_KEY|VOICE_API_KEY|TOKEN_SIGNING_KEY|INVITE_CODE)\b/],
  ['Private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
];

function* walk(d) {
  for (const name of readdirSync(d)) {
    const p = join(d, name);
    if (statSync(p).isDirectory()) yield* walk(p);
    else yield p;
  }
}

const hits = [];
let scanned = 0;
for (const file of walk(dir)) {
  if (!/\.(js|hbc|json|map)$/.test(file)) continue;
  scanned++;
  const text = readFileSync(file).toString('latin1');
  for (const [label, re] of PATTERNS) if (re.test(text)) hits.push(`${label} in ${file}`);
}
if (!scanned) {
  console.error(`No bundle files found in ${dir}`);
  process.exit(2);
}
if (hits.length) {
  console.error('Possible secrets in the app bundle:\n- ' + hits.join('\n- '));
  process.exit(1);
}
console.log(`No secrets found in ${scanned} bundle files.`);
