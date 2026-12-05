# 0008. One repository, pnpm workspace

- Date: 2026-12-05
- Status: Accepted

## Decision
The app (`apps/mobile`), the proxy (`apps/proxy`, Phase 4) and the shared request/response schemas (`packages/shared`, Phase 4) live in one repository as a pnpm workspace.

## Why
Keeps the API contract in one place and lets one CI run check both sides. Expo supports pnpm workspaces with isolated installs.

## Consequences
Install pnpm once (`npm install -g pnpm`), then `pnpm install` at the repository root.
