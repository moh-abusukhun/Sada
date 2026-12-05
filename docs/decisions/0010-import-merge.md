# 0010 · Import merges by row and `updated_at`

**Status:** accepted (Phase 3, 5 Dec 2026)

## Context

F-23 needs a way to restore a backup. A backup may be older or newer than what is on the phone, and it may be imported twice by mistake.

## Decision

Import never deletes. For each row of each table, matched by primary key:

- not on the phone: added;
- on the phone: replaced only if the file's `updated_at` is newer;
- counters (`counter`): keep the larger value.

Everything happens in one transaction, so a damaged file changes nothing. Column names are checked against the real table before they reach SQL. Recorded audio paths are cleared, since they belong to the device that made them. A file from a newer schema version is refused.

The prototype's `merge()` (sums numbers, concatenates arrays) is not ported. The owner chose not to import prototype data (5 Dec 2026).

## Consequences

- Restoring onto an empty phone (after "delete everything") gives back exactly what was exported.
- To roll the phone back to an older backup, delete everything first, then import.
