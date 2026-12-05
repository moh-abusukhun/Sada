# 0005. expo-sqlite with plain SQL migrations (no ORM)

- Date: 2026-12-05
- Status: Accepted. Supersedes the plan's tentative choice of Drizzle ORM, which the plan marked as a guess with "plain SQL" as the fallback.

## Decision
SQLite through `expo-sqlite`, with numbered SQL migrations in `src/db/migrations.ts` tracked by `PRAGMA user_version`, and one small repository per aggregate in `src/repositories/`. Repositories are the only code that writes SQL.

## Why
- Fewer moving parts in an Expo Go-only app: Drizzle's bundled migrations need extra Babel and Metro configuration (inline `.sql` imports), which is one more thing that can break on each forced SDK upgrade.
- The schema is small (10 tables) and stable; the repositories are short and fully tested.
- Tests run the real SQL and constraints in Node against an in-memory SQLite (better-sqlite3), through the same `Db` interface the app uses.

## Consequences
- Each migration runs in one transaction with its version bump; a failure leaves the previous version intact. The app refuses to open a database written by a newer version.
- WAL journal mode and foreign keys are switched on at launch.
- Settings are key/value rows with JSON values validated by zod on read; a corrupt value falls back to the default.

## Revisit when
Queries get complex enough that a typed query builder would prevent real bugs.
