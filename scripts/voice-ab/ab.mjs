#!/usr/bin/env node
/**
 * Blind A/B of your cloned voice: ElevenLabs vs Cartesia (decision 0002).
 * You run this on your own computer, with your own API keys. Your recordings
 * go from your computer straight to the two providers; nothing goes to GitHub
 * or to the Sada proxy. Everything it writes stays in voice-samples/ab/,
 * which Git ignores.
 *
 *   node scripts/voice-ab/ab.mjs run        prepare recordings, clone on both, make the test lines
 *   node scripts/voice-ab/ab.mjs pick X     reveal X or Y, delete the other test voice, print set-up steps
 *   node scripts/voice-ab/ab.mjs cleanup    delete both test voices (if you stop here)
 *
 * Needs Node 22.18 or newer (it loads the proxy's TypeScript directly) and
 * ffmpeg on the PATH. Keys come from the environment: ELEVENLABS_API_KEY and
 * CARTESIA_API_KEY. AB_FAKE=1 runs everything offline with fake providers.
 */
import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SAMPLES = process.env.AB_SAMPLES ? resolve(process.env.AB_SAMPLES) : join(ROOT, 'voice-samples');
const OUT = join(SAMPLES, 'ab');
const KEY_FILE = join(OUT, 'key.json');
const AUDIO = new Set(['.mp4', '.m4a', '.mp3', '.wav', '.aac', '.caf', '.flac', '.ogg', '.webm']);
const RATE = 0.85;

/**
 * The same six lines from both providers (ARCHITECTURE §9): a visualisation
 * line, an affirmation and a daydream line, each without and with diacritics.
 */
export const LINES = [
  'أرى نفسي أجلس إلى المكتب صباحًا، وأفتح الملف الأول بهدوء.',
  'أَرَى نَفْسِي أَجْلِسُ إِلَى المَكْتَبِ صَبَاحًا، وَأَفْتَحُ المِلَفَّ الأَوَّلَ بِهُدُوءٍ.',
  'أنا أبدأ يومي بخطوة صغيرة أقدر عليها.',
  'أَنَا أَبْدَأُ يَوْمِي بِخُطْوَةٍ صَغِيرَةٍ أَقْدِرُ عَلَيْهَا.',
  'تخيّل ضوء الشمس يدخل من النافذة، ورائحة القهوة تملأ المكان.',
  'تَخَيَّلْ ضَوْءَ الشَّمْسِ يَدْخُلُ مِنَ النَّافِذَةِ، وَرَائِحَةَ القَهْوَةِ تَمْلَأُ المَكَانَ.',
];

const log = (s = '') => console.log(s);
const die = (s) => {
  console.error(`\n✗ ${s}\n`);
  process.exit(1);
};

function nodeOk() {
  const [maj, min] = process.versions.node.split('.').map(Number);
  return maj > 22 || (maj === 22 && min >= 18);
}

function hasFfmpeg() {
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function seconds(file) {
  const out = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', file],
    { encoding: 'utf8' },
  );
  return Number(out.trim()) || 0;
}

/** Your recordings, in name order (only the top level of voice-samples/). */
export function findRecordings(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => AUDIO.has(extname(f).toLowerCase()) && statSync(join(dir, f)).isFile())
    .sort()
    .map((f) => join(dir, f));
}

/**
 * Light preparation, never denoising (ARCHITECTURE §9): mono 44.1 kHz 16-bit
 * WAV at about −20 LUFS for every recording, plus one 20-second clip from the
 * longest recording for Cartesia (which clones from a single clip).
 */
function prepare(files) {
  const dir = join(OUT, 'prepared');
  mkdirSync(dir, { recursive: true });
  const prepared = files.map((src, i) => {
    const dst = join(dir, `${String(i + 1).padStart(2, '0')}.wav`);
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', src, '-ac', '1', '-ar', '44100', '-af', 'loudnorm=I=-20:TP=-2', '-c:a', 'pcm_s16le', dst]);
    return dst;
  });
  const longest = prepared.map((f) => [f, seconds(f)]).sort((a, b) => b[1] - a[1])[0];
  const start = longest[1] > 26 ? 3 : 0;
  const clip = join(dir, 'cartesia-clip.wav');
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-ss', String(start), '-t', '20', '-i', longest[0], '-c:a', 'pcm_s16le', clip]);
  return { prepared, clip };
}

function asFile(path) {
  return new File([readFileSync(path)], basename(path), { type: 'audio/wav' });
}

function fakeProvider(name) {
  let n = 0;
  return {
    name,
    async clone() {
      n += 1;
      return `${name}-fake-${n}`;
    },
    async speak(id, text) {
      return new TextEncoder().encode(`${id}:${text}`).buffer;
    },
    async remove() {},
  };
}

async function providers() {
  if (process.env.AB_FAKE === '1') return { elevenlabs: fakeProvider('elevenlabs'), cartesia: fakeProvider('cartesia') };
  const e = process.env.ELEVENLABS_API_KEY;
  const c = process.env.CARTESIA_API_KEY;
  if (!e || !c) die('Set ELEVENLABS_API_KEY and CARTESIA_API_KEY first (see scripts/voice-ab/README.md).');
  const voice = await import('../../apps/proxy/src/voice.ts');
  return { elevenlabs: voice.elevenLabs(e), cartesia: voice.cartesia(c) };
}

function describe(e) {
  return e && typeof e === 'object' && 'status' in e ? `HTTP ${e.status}: ${e.detail}` : String(e?.message ?? e);
}

/** Which provider is X and which is Y, decided at random and kept out of sight until `pick`. */
export function blindLabels(rand = () => randomInt(2)) {
  return rand() === 0 ? { X: 'elevenlabs', Y: 'cartesia' } : { X: 'cartesia', Y: 'elevenlabs' };
}

function listenPage(count) {
  const rows = Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    return `<section><h2>${n}. ${LINES[i]}</h2>
<p><b>X</b> <audio controls preload="none" src="lines/${n}-X.mp3"></audio></p>
<p><b>Y</b> <audio controls preload="none" src="lines/${n}-Y.mp3"></audio></p></section>`;
  }).join('\n');
  return `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>صدى: اختبار الصوت</title>
<style>body{font:18px/1.6 system-ui;max-width:720px;margin:24px auto;padding:0 16px}section{border-top:1px solid #ccc;padding:8px 0}h2{font-size:18px}</style>
<h1>أي الصوتين أقرب إليك؟</h1>
<p>استمع لكل سطر من X ثم Y بسماعات. لا تنظر في key.json. ثم شغّل: <code dir="ltr">node scripts/voice-ab/ab.mjs pick X</code> أو <code dir="ltr">pick Y</code>.</p>
${rows}</html>`;
}

async function consent() {
  if (process.env.AB_YES === '1') return;
  log('This uploads your recordings to ElevenLabs and Cartesia to make two test voices.');
  log('Only do this with your own voice. The losing test voice is deleted when you pick.');
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = (await rl.question('Type "my voice" to confirm it is your own voice: ')).trim().toLowerCase();
  rl.close();
  if (answer !== 'my voice') die('Stopped. Nothing was uploaded.');
}

async function run() {
  if (!nodeOk()) die(`Node 22.18 or newer is needed (you have ${process.versions.node}).`);
  if (!hasFfmpeg()) die('ffmpeg is needed. On Windows: winget install Gyan.FFmpeg, then open a new terminal.');
  if (existsSync(KEY_FILE)) die('A test already exists. Run "pick X" or "cleanup" first.');
  const files = findRecordings(SAMPLES);
  if (!files.length) die(`No recordings found in ${SAMPLES}.`);
  const total = files.reduce((s, f) => s + seconds(f), 0);
  log(`Found ${files.length} recordings, ${Math.round(total)} s in total.`);
  if (total < 60) log('⚠ Under a minute of speech; clones are usually better with 1–3 minutes.');
  const p = await providers();
  await consent();

  log('Preparing recordings (mono, 44.1 kHz, about −20 LUFS)…');
  const { prepared, clip } = prepare(files);
  const labels = blindLabels();
  const voices = {};
  const save = () => writeFileSync(KEY_FILE, JSON.stringify({ labels, voices, created: new Date().toISOString() }, null, 2));
  mkdirSync(join(OUT, 'lines'), { recursive: true });

  for (const name of ['elevenlabs', 'cartesia']) {
    log(`Cloning on ${name === 'elevenlabs' ? 'provider 1' : 'provider 2'}…`);
    const upload = name === 'elevenlabs' ? prepared.map(asFile) : [asFile(clip)];
    try {
      voices[name] = await p[name].clone(upload, 'Sada A/B test');
    } catch (e) {
      save();
      die(`Cloning failed on ${name}: ${describe(e)}\nRun "cleanup" to delete any voice already made.`);
    }
    save();
  }

  log(`Making ${LINES.length} lines from each…`);
  for (const [label, name] of Object.entries(labels)) {
    for (let i = 0; i < LINES.length; i++) {
      try {
        const audio = await p[name].speak(voices[name], LINES[i], RATE);
        writeFileSync(join(OUT, 'lines', `${i + 1}-${label}.mp3`), Buffer.from(audio));
      } catch (e) {
        die(`Speech failed (${label}, line ${i + 1}): ${describe(e)}\nRun "cleanup" to delete both test voices.`);
      }
    }
  }
  writeFileSync(join(OUT, 'listen.html'), listenPage(LINES.length));
  log('');
  log(`✓ Done. Open ${join(OUT, 'listen.html')} in your browser and listen with headphones.`);
  log('  Then run: node scripts/voice-ab/ab.mjs pick X   (or pick Y)');
}

function readKey() {
  if (!existsSync(KEY_FILE)) die('No test found. Run "run" first.');
  return JSON.parse(readFileSync(KEY_FILE, 'utf8'));
}

async function pick(choice) {
  const c = String(choice ?? '').toUpperCase();
  if (c !== 'X' && c !== 'Y') die('Say which one you preferred: pick X or pick Y.');
  const key = readKey();
  const winner = key.labels[c];
  const loser = winner === 'elevenlabs' ? 'cartesia' : 'elevenlabs';
  const p = await providers();
  log(`You picked ${c}: ${winner === 'elevenlabs' ? 'ElevenLabs' : 'Cartesia'}.`);
  if (key.voices[loser]) {
    try {
      await p[loser].remove(key.voices[loser]);
      log(`✓ Deleted the ${loser} test voice.`);
    } catch (e) {
      log(`⚠ Could not delete the ${loser} test voice (${describe(e)}); delete it in their dashboard.`);
    }
  }
  writeFileSync(
    KEY_FILE,
    JSON.stringify({ ...key, picked: c, winner, voices: { [winner]: key.voices[winner] } }, null, 2),
  );
  log('');
  log('Set up the Sada proxy with your voice (in apps/proxy):');
  log(`  1. In wrangler.toml set VOICE_PROVIDER = "${winner}"`);
  log(`  2. pnpm exec wrangler secret put VOICE_API_KEY     (paste your ${winner} API key)`);
  log(`  3. pnpm exec wrangler secret put VOICE_ID          (paste: ${key.voices[winner]})`);
  log('  4. pnpm exec wrangler deploy');
  log('Then Settings → صوتك in the app shows your voice as ready.');
}

async function cleanup() {
  const key = readKey();
  const p = await providers();
  for (const [name, id] of Object.entries(key.voices ?? {})) {
    if (key.winner === name) continue;
    try {
      await p[name].remove(id);
      log(`✓ Deleted the ${name} test voice.`);
    } catch (e) {
      log(`⚠ Could not delete the ${name} test voice (${describe(e)}).`);
    }
  }
  writeFileSync(KEY_FILE.replace(/key\.json$/, `key-cleaned-${Date.now()}.json`), JSON.stringify(key, null, 2));
  rmSync(KEY_FILE);
  log('Test voices removed (your picked voice, if any, is kept).');
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('ab.mjs')) {
  const [cmd, arg] = process.argv.slice(2);
  const commands = { run, pick: () => pick(arg), cleanup };
  if (!commands[cmd]) {
    log('Usage: node scripts/voice-ab/ab.mjs run | pick X | pick Y | cleanup');
    process.exit(cmd ? 1 : 0);
  }
  await commands[cmd]();
}
