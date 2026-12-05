# 0007. A day ends at 04:00

- Date: 2026-12-05
- Status: Accepted (owner's answer)

## Decision
Anything written before 04:00 local time belongs to the previous day (`dayKeyFor(now, 4)` in `src/domain/time.ts`). The phase of day follows the prototype: morning 04:00–11:59, day 12:00–17:59, evening 18:00–03:59.

## Consequences
- An evening session that runs past midnight stays on the same day, and the next morning's "previous question" is found correctly.
- The day key is built from calendar parts, not by subtracting 24 hours, so daylight-saving changes cannot skip or repeat a day. Tests pin a time zone with DST to cover this.
- `rollover_hour` is stored as a setting (default 4) so it can be changed later without a migration; there is no UI for it.
