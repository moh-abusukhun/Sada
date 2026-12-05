import {
  ChatRequest,
  DEFAULT_SPEECH_RATE,
  DeviceRequest,
  GenerateRequest,
  MAX_VOICE_BYTES,
  MAX_VOICE_FILES,
  SpeakRequest,
  SSE_DONE,
  sseError,
  sseText,
  type ErrorCode,
  type VoiceStatus,
} from '@sada/shared';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { hashForLog, inviteMatches, issueToken, verifyToken } from './auth';
import { ClaudeRefused, type Claude } from './claude';
import { chatMessages, COACH, generatePrompt } from './prompts';
import type { LimitKind, RateLimiter } from './rateLimit';
import type { StoredVoice, VoiceProvider, VoiceStore } from './voice';

export interface Env {
  ANTHROPIC_API_KEY: string;
  CLAUDE_MODEL?: string;
  TOKEN_SIGNING_KEY: string;
  INVITE_CODE: string;
  RATE_LIMITER?: DurableObjectNamespace;
  /** Voice (Phase 6): `elevenlabs` or `cartesia`, its API key, optional model. */
  VOICE_PROVIDER?: string;
  VOICE_API_KEY?: string;
  VOICE_MODEL?: string;
  /** The owner's voice made by the A/B script (scripts/voice-ab), if any. */
  VOICE_ID?: string;
  VOICE_REGISTRY?: DurableObjectNamespace;
}

export interface Deps {
  claude(env: Env): Claude;
  limiter(env: Env): RateLimiter;
  voice(env: Env): VoiceProvider | null;
  voices(env: Env): VoiceStore;
}

type Vars = { device: string };
type C = Context<{ Bindings: Env; Variables: Vars }>;

const STATUS: Record<ErrorCode, 400 | 401 | 404 | 413 | 422 | 429 | 502 | 503> = {
  bad_request: 400,
  unauthorized: 401,
  no_voice: 404,
  too_large: 413,
  refused: 422,
  rate_limited: 429,
  upstream: 502,
  voice_off: 503,
};

/** Recording types accepted for cloning (iPhone voice memos are AAC in .m4a/.mp4). */
const AUDIO_TYPE = /^(audio\/[\w.+-]+|video\/mp4)$/i;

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

  // Requests are small, except the recordings sent once for cloning.
  const small = bodyLimit({ maxSize: 64 * 1024, onError: (c) => c.json({ error: 'too_large' }, 413) });
  const recordings = bodyLimit({
    maxSize: MAX_VOICE_BYTES + 256 * 1024,
    onError: (c) => c.json({ error: 'too_large' }, 413),
  });
  app.use('*', (c, next) => (c.req.method === 'POST' && c.req.path === '/v1/voice' ? recordings : small)(c, next));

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

  const authed = async (c: C) => {
    const auth = c.req.header('authorization');
    const device = await verifyToken(auth?.replace(/^Bearer\s+/i, ''), c.env.TOKEN_SIGNING_KEY);
    if (device) c.set('device', device);
    return device;
  };
  const limited = (c: C, kind: LimitKind) => deps.limiter(c.env).hit(kind, c.get('device'));

  // Everything under /v1/coach needs a device token and counts toward the limit.
  app.use('/v1/coach/*', async (c, next) => {
    if (!(await authed(c))) return fail(c, 'unauthorized');
    if (!(await limited(c, 'ai'))) return fail(c, 'rate_limited');
    await next();
  });

  // Voice: a device token and a configured provider.
  app.use('/v1/voice/*', async (c, next) => {
    if (!(await authed(c))) return fail(c, 'unauthorized');
    if (!deps.voice(c.env)) return fail(c, 'voice_off');
    await next();
  });
  app.use('/v1/voice', async (c, next) => {
    if (!(await authed(c))) return fail(c, 'unauthorized');
    if (!deps.voice(c.env)) return fail(c, 'voice_off');
    await next();
  });

  /** This device's voice: its own clone, else the owner's set-up voice unless it was deleted. */
  const currentVoice = async (c: C): Promise<(StoredVoice & { setup: boolean }) | null> => {
    const provider = deps.voice(c.env)!;
    const store = deps.voices(c.env);
    const own = await store.get(c.get('device'));
    if (own && own.provider === provider.name) return { ...own, setup: false };
    if (c.env.VOICE_ID && !(await store.setupVoiceDeleted()))
      return { id: c.env.VOICE_ID, provider: provider.name, setup: true };
    return null;
  };
  const status = async (v: StoredVoice | null): Promise<VoiceStatus> =>
    v
      ? { status: 'ready', provider: v.provider, tag: await hashForLog(`${v.provider}:${v.id}`) }
      : { status: 'none', provider: null, tag: null };

  app.get('/v1/voice', async (c) => c.json(await status(await currentVoice(c))));

  // F-20: clone from 1–5 recordings, only with the owner's consent.
  app.post('/v1/voice', async (c) => {
    if (!(await limited(c, 'clone'))) return fail(c, 'rate_limited');
    const form = await c.req.formData().catch(() => null);
    if (!form || form.get('consent') !== 'true') return fail(c, 'bad_request');
    const files = form.getAll('files').filter((f): f is File => f instanceof File);
    if (!files.length || files.length > MAX_VOICE_FILES) return fail(c, 'bad_request');
    if (files.some((f) => !AUDIO_TYPE.test(f.type) || f.size === 0)) return fail(c, 'bad_request');
    if (files.reduce((n, f) => n + f.size, 0) > MAX_VOICE_BYTES) return fail(c, 'too_large');
    const provider = deps.voice(c.env)!;
    const store = deps.voices(c.env);
    const device = c.get('device');
    try {
      const id = await provider.clone(files, 'Sada');
      const old = await store.get(device);
      await store.set(device, { id, provider: provider.name });
      // Replacing a clone deletes the old one at the provider.
      if (old && old.provider === provider.name && old.id !== id) await provider.remove(old.id).catch(() => undefined);
      return c.json(await status({ id, provider: provider.name }));
    } catch {
      return fail(c, 'upstream');
    }
  });

  app.post('/v1/voice/speak', async (c) => {
    if (!(await limited(c, 'speak'))) return fail(c, 'rate_limited');
    const body = SpeakRequest.safeParse(await c.req.json().catch(() => null));
    if (!body.success) return fail(c, 'bad_request');
    const voice = await currentVoice(c);
    if (!voice) return fail(c, 'no_voice');
    try {
      const audio = await deps.voice(c.env)!.speak(voice.id, body.data.text, body.data.speed ?? DEFAULT_SPEECH_RATE);
      return new Response(audio, { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'no-store' } });
    } catch {
      return fail(c, 'upstream');
    }
  });

  // F-20: "احذف صوتي" deletes the voice at the provider and forgets it here.
  app.delete('/v1/voice', async (c) => {
    const voice = await currentVoice(c);
    if (voice) {
      try {
        await deps.voice(c.env)!.remove(voice.id);
      } catch {
        return fail(c, 'upstream');
      }
      const store = deps.voices(c.env);
      if (voice.setup) await store.markSetupVoiceDeleted();
      else await store.clear(c.get('device'));
    }
    return c.json(await status(null));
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
