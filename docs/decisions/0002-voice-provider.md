# 0002. Voice cloning provider

- Date: 2026-12-05
- Status: Accepted; final pick by blind A/B (Phase 6, or earlier with the owner's OK)

## Decision
ElevenLabs (instant voice clone) first, Cartesia (Sonic 3.6) runner-up. Both sit behind one `VoiceProvider` interface in the proxy, so switching is a configuration change.

## Why
Both support Arabic, clone from a short sample, and delete a voice by API (needed for F-20). Azure Personal Voice and Google Chirp 3 Instant Custom Voice need an application or a sales allowlist.

## Consequences
- The owner's recordings live in `voice-samples/`, which is git-ignored and checked in CI (the repository is public).
- Uploading the recordings to either provider for the A/B needs the owner's explicit OK; test voices are deleted afterwards.

## Revisit when
The A/B result is in, or pricing or Arabic quality changes.

## As built (Phase 6)
- The owner chose "Blind A/B, I run the script" (2026-12-05). `scripts/voice-ab/ab.mjs` runs on the owner's computer with the owner's keys: it prepares the recordings with ffmpeg (mono 44.1 kHz, about −20 LUFS, no denoising; a 20 s clip for Cartesia), asks for consent, clones on both, makes six Arabic lines from each under random labels X / Y, and on `pick` deletes the losing test voice and prints the proxy set-up. It loads the proxy's own `src/voice.ts`, so the request shapes are tried for real before deployment.
- The winning voice reaches the Worker as the `VOICE_ID` secret; a phone can still clone its own voice in the app (consent required), which replaces it. "احذف صوتي" deletes whichever voice the phone uses at the provider.
- ⚠️ Provider request shapes (ElevenLabs `eleven_multilingual_v2`, Cartesia `sonic-3.6` with `Cartesia-Version: 2026-08-14`) come from their API references as found by search in December 2026; the docs sites were not reachable from the build sandbox. `VOICE_MODEL` overrides the model.
