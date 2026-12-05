# Sada proxy

A small Cloudflare Worker between the app and Claude. It keeps the Anthropic API key off the phone, checks every request, limits how often a phone can call it, and streams the coach's replies. It stores no content: logs hold only the route, status, time taken and a short hash of the device id.

| Route | What it does |
|---|---|
| `POST /v1/device` | Exchanges the invite code for this phone's device token (10 tries an hour per IP) |
| `POST /v1/coach/generate` | One suggestion: `ifthen`, `viz_script`, `affirmations`, `daydream`, `bedtime_question`, `patterns` |
| `POST /v1/coach/chat` | Coach chat, streamed as server-sent events |
| `GET /v1/voice` | Your voice's status: `none` or `ready`, the provider, and a tag that changes when the voice changes |
| `POST /v1/voice` | Clone from 1–5 recordings (10 MB at most), only with `consent=true` |
| `POST /v1/voice/speak` | One line (≤ 500 characters) as MP3 in your voice, at rate 0.85 |
| `DELETE /v1/voice` | Deletes your voice at the provider and forgets it here |
| `GET /v1/health` | `{ "ok": true }` |

Coach and generate calls need the device token, and are limited to 10 a minute and 150 a day per phone (a guess, in `src/rateLimit.ts`). The prompts are the prototype's, in `src/prompts.ts`. Request shapes are in `packages/shared`.

## Voice (Phase 6, optional)

The voice routes need `VOICE_PROVIDER` (`elevenlabs` or `cartesia`, in `wrangler.toml`) and the secret `VOICE_API_KEY`; without them they answer `voice_off` and the app says so. The blind A/B script (`scripts/voice-ab`) makes your voice and prints the exact steps, including the secret `VOICE_ID` so the app uses that voice without uploading the recordings again. The Worker keeps only which voice id belongs to which phone (a Durable Object); recordings pass straight through to the provider and are never stored. Speech is limited to 30 lines a minute and 200 a day per phone, cloning to 5 a day; the app caches every line, so a line is synthesised once.

The model is `claude-sonnet-5-5` (decision note 0004); change `CLAUDE_MODEL` in `wrangler.toml` to use another. If Claude's safety checks decline a request, the API retries it on a fallback model it picks (`fallbacks: "default"`).

## Put it online (once, about 15 minutes)

You need a free [Cloudflare account](https://dash.cloudflare.com/sign-up) and an Anthropic API key from the [Claude Console](https://console.anthropic.com/settings/keys). Setting a monthly spend limit in the Console is a good idea.

From the repository folder on your PC:

```sh
cd apps/proxy
pnpm exec wrangler login                         # opens the browser to sign in to Cloudflare
pnpm exec wrangler secret put ANTHROPIC_API_KEY  # paste the API key
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
pnpm exec wrangler secret put TOKEN_SIGNING_KEY  # paste the random text printed above
pnpm exec wrangler secret put INVITE_CODE        # choose a phrase only you know
pnpm exec wrangler deploy
```

`deploy` prints an address like `https://sada-proxy.<your-name>.workers.dev`. In Sada, open **Settings → المدرّب**, paste that address and your invite code, and tap **فعّل المدرّب**.

The rate limiter uses a SQLite-backed Durable Object, which the Workers Free plan includes.

Changing `TOKEN_SIGNING_KEY` later signs every phone out; enter the invite code again to reconnect.

## Develop and test

```sh
pnpm --filter proxy test        # routes, validation, rate limits, prompt injection, safety rules
pnpm --filter proxy dev         # local server; put the three secrets in apps/proxy/.dev.vars (git-ignored)
ANTHROPIC_API_KEY=… pnpm --filter proxy eval   # small live check of the safety rules (costs a few cents)
```

CI runs the live eval only if the repository has an `ANTHROPIC_API_KEY` secret.
