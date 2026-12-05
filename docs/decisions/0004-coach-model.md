# 0004. Coach model

- Date: 2026-12-05
- Status: Accepted (used from Phase 4)

## Decision
`claude-sonnet-5-5`, read from the proxy's `CLAUDE_MODEL` secret.

## Why
Fast streaming for short (≤ 120-word) replies at $2 / $10 per million input / output tokens. Switching to `claude-opus-5-5` is a one-variable change with no code change.

## Revisit when
Reply quality in Arabic disappoints, or a newer model is released.
