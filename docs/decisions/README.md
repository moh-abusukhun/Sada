# Decisions

One short note per decision: what was decided, why, and what would make us revisit it. Notes are never rewritten after the fact; a changed decision gets a new note that supersedes the old one.

| # | Decision | Status |
|---|---|---|
| [0001](0001-platform-expo-go.md) | Expo SDK 58 + TypeScript, run in Expo Go only | Accepted |
| [0002](0002-voice-provider.md) | Voice cloning: ElevenLabs first, Cartesia runner-up, blind A/B decides | Accepted (A/B pending) |
| [0003](0003-backend-cloudflare-workers.md) | Backend proxy on Cloudflare Workers + Hono | Accepted |
| [0004](0004-coach-model.md) | Coach model `claude-sonnet-5-5` via `CLAUDE_MODEL` | Accepted |
| [0005](0005-database-plain-sql.md) | expo-sqlite with plain SQL migrations and repositories (no ORM) | Accepted |
| [0006](0006-session-sound-loops.md) | Session sound from pre-rendered loops | Accepted |
| [0007](0007-day-boundary-0400.md) | A day ends at 04:00 | Accepted |
| [0008](0008-pnpm-monorepo.md) | One repository, pnpm workspace | Accepted |
| [0009](0009-nap-alarm-in-expo-go.md) | Nap "alarm" is a local notification while in Expo Go | Accepted |
| [0010](0010-import-merge.md) | Import merges by row and `updated_at`, never deletes | Accepted |
