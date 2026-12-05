# صدى · Sada

An Arabic-only, right-to-left phone app for a short daily practice that follows the day: a few minutes in the morning, quick notes during the day, and an evening wind-down that leaves a question for the night. Everything is stored on the phone. Tools with weak evidence are kept but labelled as personal experiments.

**Status:** Phase 7 (hardening): all phases built. Today has all fourteen morning, day and evening tools from the prototype; the Journal lists every day with content; Insight shows the last 7 days, the habit curve and hunch calibration. Settings has reminders, export, import, delete everything and an app lock. With the coach connected (see [apps/proxy](apps/proxy/README.md)), المدرّب chats with Claude and the suggestion buttons appear in the cards; without it, everything else works offline. Today has an optional session sound (binaural beats or brown noise) with a sleep-off timer, and the affirmations card can flash your own affirmations as hidden messages. With your cloned voice set up (see [scripts/voice-ab](scripts/voice-ab/README.md)), "استمع" reads the visualisation, affirmations and daydream in your voice, and your affirmations can play very quietly under the brown noise.

## Run it on your iPhone (Expo Go)

Sada runs inside the free **Expo Go** app; no Apple Developer account is needed.

One-time setup on your PC (Windows is fine):

1. Install [Node.js 22 or newer](https://nodejs.org/) and Git.
2. Install pnpm: `npm install -g pnpm`
3. Clone and install:
   ```sh
   git clone https://github.com/moh-abusukhun/Sada.git
   cd Sada
   pnpm install
   ```
4. Install **Expo Go** from the App Store on your iPhone and sign in with your Expo account. Sign in to the same account on the PC with `pnpm --filter mobile exec expo login` (Expo Go needs both sides signed in to the same account since SDK 57).

Every time:

```sh
pnpm --filter mobile start
```

Scan the QR code with the iPhone camera. The phone and the PC must be on the same Wi-Fi; if that doesn't work, use `pnpm --filter mobile start --tunnel`.

If the first launch shows the layout left-to-right, close Expo Go completely and open Sada again: the right-to-left setting is applied on the next launch.

**Expo Go versions.** Expo Go only opens projects built for its own SDK version. This project uses **SDK 58**. When the App Store updates Expo Go to a newer SDK, Sada has to be upgraded that week; turning off automatic App Store updates avoids surprises.

### Opening Sada without the PC (to be tested)

The plan is to publish with EAS Update so Expo Go can open Sada with the PC switched off. This has not been confirmed yet:

```sh
cd apps/mobile
npx eas-cli@latest login
npx eas-cli@latest init            # links the project to your Expo account (adds an id to app.json)
npx eas-cli@latest update --branch main --message "Phase 0"
```

Then, with the PC off, open Expo Go (signed in to the same account) and look for Sada under your projects. Report what you see; if it doesn't open, we decide how to proceed before Phase 1.

## Commands

Run from the repository root:

| Command | What it does |
|---|---|
| `pnpm --filter mobile start` | Start the dev server for Expo Go |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript |
| `pnpm test` | Unit, component and full-day tests (Jest, real SQL over in-memory SQLite) |
| `pnpm --filter proxy test` | Proxy routes, validation, rate limits, prompt injection and safety rules (Vitest) |
| `pnpm check:expo-go` | Fails if a dependency won't run in Expo Go or doesn't match SDK 58 |
| `node scripts/check-no-voice-samples.mjs` | Fails if a voice recording is tracked by Git |
| `node apps/mobile/scripts/gen-audio.mjs` | Regenerates the session-sound loops in `apps/mobile/assets/audio/` |
| `node scripts/voice-ab/ab.mjs run` | The blind voice A/B on your computer ([how](scripts/voice-ab/README.md)) |

CI (GitHub Actions) runs all of the above, bundles the app, scans the bundle for API keys, audits dependencies and runs a secret scan.

## Layout

```
apps/mobile/            Expo app
  app/                  routes (expo-router): (tabs)/ index, journal, coach, insight; settings/
  src/domain/           pure logic, no React or I/O (day rollover, phases, formatting)
  src/db/               SQLite: migrations, database interface, provider
  src/repositories/     the only code that writes SQL, one per table group
  src/ui/               theme tokens, header, tab bar, cards, segmented control
  src/features/         Today's cards (morning/, day/, evening/), the Today store, sound/, hidden/, coach/, settings/
  src/services/         beep, session-sound player, keep-awake, export/import, reminders, timer alerts, app lock check
  src/templates/        offline templates and examples from the prototype
  src/copy/ar.ts        every Arabic string
docs/decisions/         one note per decision
scripts/                repository checks used by CI; voice-ab/ the blind voice A/B you run
voice-samples/          your recordings for voice cloning: git-ignored, never committed
```

`apps/proxy` is the Cloudflare Worker for the coach (and later the voice); `packages/shared` holds the request and response schemas both sides use.

## Backups

Your journal lives inside Expo Go on the phone. In **Settings → بياناتك**, "صدّر نسخة من بياناتك" writes a JSON file of everything and opens the share sheet (save it to Files or iCloud Drive). You can also switch on a weekly reminder.

"استورد نسخة" merges a backup into the phone: new rows are added, a row changes only if the file's copy was edited more recently, and nothing is deleted, so importing the same file twice is harmless. "احذف كل شيء" erases everything on the phone and cancels reminders, after you type احذف to confirm.

## Check on your iPhone (Phase 3)

Automated tests cover the logic; these need the real phone:

1. **Reminders:** in Settings, turn on the evening reminder for two minutes from now, close Sada completely, and wait. Tapping the notification should open Today on مساء.
2. **Nap:** start a 3-minute nap and lock the phone. A notification should arrive at the end (not in Silent mode or Focus).
3. **App lock:** turn it on, leave Sada for over a minute, come back. Note whether iOS asks for Face ID or goes straight to the passcode (Expo Go may not allow Face ID).
4. **Backup round trip:** export, delete everything, import the file you just saved; your days should all come back.

Notifications from Sada appear under **Expo Go** in iOS Settings, because Sada runs inside it.

## Check on your iPhone (Phase 5)

1. **Binaural beats:** with headphones on and the phone's volume low, open صوت الجلسة on Today, pick نبضات ثنائية, confirm the headphone notice. Each ear should hear a slightly different tone, with a slow wobble. Listen for a click every 10 seconds (the loop point); tell me if you hear one.
2. **Brown noise and volume:** switch to ضجيج بنّي and move the slider; at 100 % it should still be quiet.
3. **Sleep-off:** choose 10 minutes and leave the phone; the screen stays on and the sound stops after 10 minutes. Pressing the side button also stops it (Sada never plays in the background).
4. **Hidden messages:** add an affirmation, switch on الرسائل الخفية, and use the app for a minute. A faint flash should appear about every 15–35 seconds, and the counter goes up. With Reduce Motion on (Settings → Accessibility → Motion), it becomes faint static text instead.

## Check on your iPhone (Phase 6)

After the A/B and the proxy set-up:

1. **Status:** Settings → صوتك says your voice is ready. "استمع لصوتك" plays the test line.
2. **Sessions:** in تخيّل الخطوات or توكيدات اليوم, press استمع. The lines are read in your voice with the current line in bold; إيقاف stops at once. A second time, turn on Airplane Mode: it should still play (saved on the phone).
3. **Recording in the app (optional):** "احذف صوتي", then "أنشئ صوتي": record a minute, tick the consent, create. Note whether Expo Go asked for the microphone.
4. **Under the noise:** switch on الرسائل الخفية بصوتك, then play ضجيج بنّي. With headphones you may barely hear your voice; the counter in the affirmations card goes up.

## Final check on your iPhone (Phase 7)

This is what "done" means for Sada: the whole day works in Expo Go on your iPhone.

1. **A full day:** morning (wake answer, plan, visualisation, affirmations), day (evidence, hunch, nap, incubation, capture), evening (free writing, review, bedtime question). The next morning, the question shows on جواب الصباح after 04:00.
2. **VoiceOver in Arabic** (Settings → Accessibility → VoiceOver): every button, switch and tab reads a clear Arabic name; the hidden-message flash is never read; the timers announce themselves.
3. **Larger text** (Settings → Display & Brightness → Text Size, one or two steps up): nothing is cut off on Today and Settings.
4. **Dark mode:** switch the phone to dark; text and input borders stay readable.

Automated checks added in this phase:
- Colour contrast against WCAG 2.1 AA for both palettes (`src/ui/__tests__/contrast.test.ts`). Input borders were darkened to reach 3:1.
- Every control on every screen has an accessible name (`src/__tests__/a11y.test.tsx`).

The dependency audit shows 8 moderate advisories, none high or critical. They are in `glob` and `minimatch`, used by Jest and Expo's build fingerprinting, and none of that code ships in the app. CI fails on high or critical.

## Rules

- **Expo Go only.** No custom native modules. `pnpm check:expo-go` enforces it.
- **Right-to-left Arabic.** Copy comes verbatim from the prototype; new copy is marked in `src/copy/ar.ts` until the owner approves it.
- **A day ends at 04:00.** Anything written before 4 AM belongs to the previous day ([0007](docs/decisions/0007-day-boundary-0400.md)).
- **Private by default.** Data stays on the phone. Nothing leaves it except through buttons that say so.
- **No secrets in the repository or the app.** This repository is public. API keys live only in the proxy's secrets; `.env.example` lists names only.
- **Never commit voice recordings.** `voice-samples/` is git-ignored and CI fails if a recording is tracked.
