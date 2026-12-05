# 0003. Backend proxy on Cloudflare Workers + Hono

- Date: 2026-12-05
- Status: Accepted (built in Phase 4)

## Decision
A small TypeScript proxy on Cloudflare Workers (Hono, zod validation, a Durable Object rate limiter) holds the Claude and voice API keys. It stores no content and never logs request bodies.

## Why
Tiny surface, streams Claude responses, nothing to patch, generous free tier. API keys never ship inside the app.

## Revisit when
Workers' limits get in the way of audio upload (then Fly.io), or free-tier limits checked in Phase 4 don't fit.
