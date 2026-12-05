import { ChatRequest, DeviceRequest, GenerateRequest, SSE_DONE, sseError, sseText, type ErrorCode } from '@sada/shared';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { hashForLog, inviteMatches, issueToken, verifyToken } from './auth';
import { ClaudeRefused, type Claude } from './claude';
import { chatMessages, COACH, generatePrompt } from './prompts';
import type { RateLimiter } from './rateLimit';

export interface Env {
  ANTHROPIC_API_KEY: string;
  CLAUDE_MODEL?: string;
  TOKEN_SIGNING_KEY: string;
  INVITE_CODE: string;
  RATE_LIMITER?: DurableObjectNamespace;
}

export interface Deps {
  claude(env: Env): Claude;
  limiter(env: Env): RateLimiter;
}

type Vars = { device: string };
type C = Context<{ Bindings: Env; Variables: Vars }>;

const STATUS: Record<ErrorCode, 400 | 401 | 413 | 422 | 429 | 502> = {
  bad_request: 400,
  unauthorized: 401,
  too_large: 413,
  refused: 422,
  rate_limited: 429,
  upstream: 502,
};

const fail = (c: C, error: ErrorCode) => c.json({ error }, STATUS[error]);

/** Shorter answers think less. */
const EFFORT: Record<GenerateRequest['kind'], 'low' | 'medium'> = {
  ifthen: 'low',
  bedtime_question: 'low',
  affirmations: 'low',
  viz_script: 'medium',
  daydream: 'medium',
  patterns: 'medium',
};

/**
 * The Sada proxy. Request bodies are never logged or stored: logs hold the
 * route, status, latency and a hash of the device id.
 */
export function createApp(deps: Deps) {
  const app = new Hono<{ Bindings: Env; Variables: Vars }>();

  app.use('*', bodyLimit({ maxSize: 64 * 1024, onError: (c) => c.json({ error: 'too_large' }, 413) }));

  app.use('*', async (c, next) => {
    const start = Date.now();
    await next();
    const device = c.get('device');
    console.log(
      JSON.stringify({
        route: c.req.path,
        status: c.res.status,
        ms: Date.now() - start,
        device: device ? await hashForLog(device) : undefined,
      }),
    );
  });

  app.get('/v1/health', (c) => c.json({ ok: true }));

  app.post('/v1/device', async (c) => {
    const ip = c.req.header('cf-connecting-ip') ?? 'unknown';
    if (!(await deps.limiter(c.env).hit('device', ip))) return fail(c, 'rate_limited');
    const body = DeviceRequest.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return fail(c, 'bad_request');
    if (!(await inviteMatches(body.data.invite.trim(), c.env.INVITE_CODE, c.env.TOKEN_SIGNING_KEY)))
      return fail(c, 'unauthorized');
    return c.json({ token: await issueToken(c.env.TOKEN_SIGNING_KEY) });
  });

  // Everything under /v1/coach needs a device token and counts toward the limit.
  app.use('/v1/coach/*', async (c, next) => {
    const auth = c.req.header('authorization');
    const device = await verifyToken(auth?.replace(/^Bearer\s+/i, ''), c.env.TOKEN_SIGNING_KEY);
    if (!device) return fail(c, 'unauthorized');
    c.set('device', device);
    if (!(await deps.limiter(c.env).hit('ai', device))) return fail(c, 'rate_limited');
    await next();
  });

  app.post('/v1/coach/generate', async (c) => {
    const body = GenerateRequest.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return fail(c, 'bad_request');
    const { system, user } = generatePrompt(body.data);
    try {
      const text = await deps
        .claude(c.env)
        .complete({ system, messages: [{ role: 'user', content: user }], effort: EFFORT[body.data.kind] });
      return c.json({ text });
    } catch (e) {
      return fail(c, e instanceof ClaudeRefused ? 'refused' : 'upstream');
    }
  });

  app.post('/v1/coach/chat', async (c) => {
    const body = ChatRequest.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return fail(c, 'bad_request');
    const claude = deps.claude(c.env);
    const messages = chatMessages(body.data.messages, body.data.context);
    const encoder = new TextEncoder();
    const signal = c.req.raw.signal;
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (s: string) => controller.enqueue(encoder.encode(s));
        try {
          await claude.stream({ system: COACH, messages, effort: 'medium' }, (t) => send(sseText(t)), signal);
          send(SSE_DONE);
        } catch (e) {
          send(sseError(e instanceof ClaudeRefused ? 'refused' : 'upstream'));
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store' },
    });
  });

  app.notFound((c) => c.json({ error: 'bad_request' }, 404));
  app.onError((_e, c) => c.json({ error: 'upstream' }, 500));
  return app;
}
