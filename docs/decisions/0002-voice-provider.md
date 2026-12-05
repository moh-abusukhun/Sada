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
