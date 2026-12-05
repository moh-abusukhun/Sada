# 0001. Expo SDK 58 + TypeScript, run in Expo Go only

- Date: 2026-12-05
- Status: Accepted (owner approved the plan by decision card)

## Decision
Sada is an Expo (SDK 58, React Native 0.88) app in TypeScript. It runs inside the free **Expo Go** app on the owner's iPhone for every phase. The owner chose not to join the Apple Developer Program.

## Why
- Reminders that fire with the app closed need native local notifications; Expo Go provides them. A PWA cannot do reliable iOS reminders.
- Expo Go needs no paid Apple account and works from Windows.
- The code stays ready for a development build later; nothing here blocks that switch.

## Consequences
- Only native modules bundled in Expo Go may be used. CI enforces it (`pnpm check:expo-go`).
- The project must upgrade its Expo SDK when the App Store's Expo Go moves to a new SDK (Expo Go runs only the newest one). On 5 Dec 2026 the App Store listing showed Expo Go 58.0.8 with SDK 58 support.
- Since SDK 57, Expo Go and the Expo CLI must be signed in to the same Expo account to open a project.
- Data lives inside Expo Go's sandbox: deleting Expo Go deletes the journal. Export moves up to Phase 1.
- RTL is forced through the `expo-localization` config plugin, which writes `extra.forcesRTL` for Expo Go to read. The root view also sets `direction: 'rtl'`, so the layout is mirrored even before the native flag takes effect on the next launch.
- Descoped or changed features (F-07 alarm, background audio, store build) are listed in the plan and in [0009](0009-nap-alarm-in-expo-go.md).

## Revisit when
The owner joins the Apple Developer Program, or Expo Go stops being able to open Sada without the PC.
