import { MAX_SPEAK_CHARS, MAX_VOICE_BYTES } from '@sada/shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, type Env } from '../src/app';
import { memoryLimiter } from '../src/rateLimit';
import { cartesia, elevenLabs, memoryVoiceStore, type VoiceProvider, type VoiceStore } from '../src/voice';

const base: Env = { ANTHROPIC_API_KEY: 'k', TOKEN_SIGNING_KEY: 'signing-secret', INVITE_CODE: 'صدى' };

let provider: VoiceProvider & { cloned: File[][]; spoken: [string, string, number][]; removed: string[] };
let store: VoiceStore;
let configured: boolean;
let app: ReturnType<typeof createApp>;

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  let n = 0;
  provider = {
    name: 'elevenlabs',
    cloned: [],
    spoken: [],
    removed: [],
    async clone(files) {
      provider.cloned.push(files);
      n += 1;
      return `voice-${n}`;
    },
    async speak(id, text, speed) {
      provider.spoken.push([id, text, speed]);
      return new TextEncoder().encode(`mp3:${id}`).buffer as ArrayBuffer;
    },
    async remove(id) {
      provider.removed.push(id);
    },
  };
  store = memoryVoiceStore();
  configured = true;
  const limiter = memoryLimiter();
  app = createApp({
    claude: () => {
      throw new Error('unused');
    },
    limiter: () => limiter,
    voice: () => (configured ? provider : null),
    voices: () => store,
  });
});

async function token(env: Env = base) {
  const r = await app.request(
    '/v1/device',
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ invite: 'صدى' }) },
    env,
  );
  return ((await r.json()) as { token: string }).token;
}

const auth = (t: string) => ({ authorization: `Bearer ${t}` });

function recordings(n = 2, type = 'audio/mp4', bytes = 1000) {
  const form = new FormData();
  form.append('consent', 'true');
  for (let i = 0; i < n; i++) form.append('files', new File([new Uint8Array(bytes)], `${i}.m4a`, { type }));
  return form;
}

const speak = (t: string, body: unknown, env: Env = base) =>
  app.request(
    '/v1/voice/speak',
    { method: 'POST', headers: { ...auth(t), 'content-type': 'application/json' }, body: JSON.stringify(body) },
    env,
  );

describe('voice routes', () => {
  it('need a device token, and say so when no provider is set up', async () => {
    expect((await app.request('/v1/voice', {}, base)).status).toBe(401);
    expect((await speak('nope', { text: 'مرحبا' })).status).toBe(401);
    const t = await token();
    configured = false;
    const r = await app.request('/v1/voice', { headers: auth(t) }, base);
    expect(r.status).toBe(503);
    expect(await r.json()).toEqual({ error: 'voice_off' });
  });

  it('cannot clone without consent, with no files, too many, or non-audio files', async () => {
    const t = await token();
    const post = (form: FormData) => app.request('/v1/voice', { method: 'POST', headers: auth(t), body: form }, base);
    const noConsent = recordings();
    noConsent.delete('consent');
    expect((await post(noConsent)).status).toBe(400);
    expect((await post(recordings(0))).status).toBe(400);
    expect((await post(recordings(6))).status).toBe(400);
    expect((await post(recordings(1, 'text/plain'))).status).toBe(400);
    expect(provider.cloned).toHaveLength(0);
  });

  it('refuses recordings over 10 MB', async () => {
    const t = await token();
    const r = await app.request(
      '/v1/voice',
      { method: 'POST', headers: auth(t), body: recordings(2, 'audio/mp4', MAX_VOICE_BYTES / 2 + 10) },
      base,
    );
    expect(r.status).toBe(413);
    expect(provider.cloned).toHaveLength(0);
  });

  it('clones, speaks at the prototype rate, replaces and deletes a voice', async () => {
    const t = await token();
    expect(await (await app.request('/v1/voice', { headers: auth(t) }, base)).json()).toEqual({
      status: 'none',
      provider: null,
      tag: null,
    });
    expect((await speak(t, { text: 'أنا هادئ' })).status).toBe(404);

    const r = await app.request('/v1/voice', { method: 'POST', headers: auth(t), body: recordings(4) }, base);
    expect(r.status).toBe(200);
    const made = (await r.json()) as { status: string; provider: string; tag: string };
    expect(made).toMatchObject({ status: 'ready', provider: 'elevenlabs' });
    expect(made.tag).toMatch(/^[\w-]{10}$/);
    expect(made.tag).not.toContain('voice-1');
    expect(provider.cloned[0]).toHaveLength(4);

    const audio = await speak(t, { text: 'أنا هادئ' });
    expect(audio.headers.get('content-type')).toBe('audio/mpeg');
    expect(await audio.text()).toBe('mp3:voice-1');
    expect(provider.spoken[0]).toEqual(['voice-1', 'أنا هادئ', 0.85]);
    expect((await speak(t, { text: 'x'.repeat(MAX_SPEAK_CHARS + 1) })).status).toBe(400);
    expect((await speak(t, { text: '   ' })).status).toBe(400);

    // A new clone replaces the old one, which is deleted at the provider.
    await app.request('/v1/voice', { method: 'POST', headers: auth(t), body: recordings(1) }, base);
    expect(provider.removed).toEqual(['voice-1']);

    const del = await app.request('/v1/voice', { method: 'DELETE', headers: auth(t) }, base);
    expect(await del.json()).toEqual({ status: 'none', provider: null, tag: null });
    expect(provider.removed).toEqual(['voice-1', 'voice-2']);
    expect((await speak(t, { text: 'أنا هادئ' })).status).toBe(404);
  });

  it("uses the owner's set-up voice until it is deleted from the app", async () => {
    const env = { ...base, VOICE_ID: 'setup-voice' };
    const t = await token(env);
    expect(await (await app.request('/v1/voice', { headers: auth(t) }, env)).json()).toMatchObject({
      status: 'ready',
      provider: 'elevenlabs',
    });
    await speak(t, { text: 'سطر' }, env);
    expect(provider.spoken[0][0]).toBe('setup-voice');
    await app.request('/v1/voice', { method: 'DELETE', headers: auth(t) }, env);
    expect(provider.removed).toEqual(['setup-voice']);
    expect((await speak(t, { text: 'سطر' }, env)).status).toBe(404);
    // Another phone with a token doesn't get it back either.
    const other = await token(env);
    expect((await speak(other, { text: 'سطر' }, env)).status).toBe(404);
  });

  it('keeps each device to its own clone', async () => {
    const a = await token();
    const b = await token();
    await app.request('/v1/voice', { method: 'POST', headers: auth(a), body: recordings(1) }, base);
    expect((await speak(b, { text: 'سطر' })).status).toBe(404);
    await app.request('/v1/voice', { method: 'DELETE', headers: auth(b) }, base);
    expect(provider.removed).toEqual([]);
  });

  it('reports a provider failure without details', async () => {
    const t = await token();
    provider.clone = async () => {
      throw new Error('secret detail');
    };
    const r = await app.request('/v1/voice', { method: 'POST', headers: auth(t), body: recordings(1) }, base);
    expect(r.status).toBe(502);
    expect(await r.json()).toEqual({ error: 'upstream' });
  });
});

describe('provider requests', () => {
  function recorder(response: () => Response) {
    const calls: { url: string; init: RequestInit }[] = [];
    const f = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return response();
    }) as unknown as typeof fetch;
    return { calls, f };
  }

  it('ElevenLabs: instant clone with every file, mp3 speech, delete', async () => {
    const r = recorder(() => Response.json({ voice_id: 'v1' }));
    const p = elevenLabs('key', undefined, r.f);
    const files = [new File(['a'], 'a.m4a', { type: 'audio/mp4' }), new File(['b'], 'b.m4a', { type: 'audio/mp4' })];
    expect(await p.clone(files, 'Sada')).toBe('v1');
    expect(r.calls[0].url).toBe('https://api.elevenlabs.io/v1/voices/add');
    expect((r.calls[0].init.headers as Record<string, string>)['xi-api-key']).toBe('key');
    const form = r.calls[0].init.body as FormData;
    expect(form.getAll('files')).toHaveLength(2);
    expect(form.get('name')).toBe('Sada');

    await p.speak('v1', 'أنا هادئ', 0.85);
    expect(r.calls[1].url).toBe('https://api.elevenlabs.io/v1/text-to-speech/v1?output_format=mp3_44100_128');
    expect(JSON.parse(r.calls[1].init.body as string)).toEqual({
      text: 'أنا هادئ',
      model_id: 'eleven_multilingual_v2',
      voice_settings: { speed: 0.85 },
    });
    await p.remove('v1');
    expect(r.calls[2]).toMatchObject({ url: 'https://api.elevenlabs.io/v1/voices/v1', init: { method: 'DELETE' } });
  });

  it('Cartesia: clones from the longest clip in Arabic, mp3 speech, delete', async () => {
    const r = recorder(() => Response.json({ id: 'c1' }));
    const p = cartesia('key', undefined, r.f);
    const short = new File(['a'], 'short.wav', { type: 'audio/wav' });
    const long = new File(['bbbb'], 'long.wav', { type: 'audio/wav' });
    expect(await p.clone([short, long], 'Sada')).toBe('c1');
    const form = r.calls[0].init.body as FormData;
    expect((form.get('clip') as File).name).toBe('long.wav');
    expect(form.get('language')).toBe('ar');
    const headers = r.calls[0].init.headers as Record<string, string>;
    expect(headers.authorization).toBe('Bearer key');
    expect(headers['cartesia-version']).toBe('2026-08-14');

    await p.speak('c1', 'سطر', 0.85);
    expect(r.calls[1].url).toBe('https://api.cartesia.ai/tts/bytes');
    expect(JSON.parse(r.calls[1].init.body as string)).toMatchObject({
      model_id: 'sonic-3.6',
      transcript: 'سطر',
      voice: { mode: 'id', id: 'c1' },
      language: 'ar',
      output_format: { container: 'mp3' },
    });
    await p.remove('c1');
    expect(r.calls[2]).toMatchObject({ url: 'https://api.cartesia.ai/voices/c1', init: { method: 'DELETE' } });
  });

  it('treats an already-deleted voice as deleted, and surfaces other errors', async () => {
    const gone = recorder(() => new Response('', { status: 404 }));
    await expect(elevenLabs('k', undefined, gone.f).remove('v')).resolves.toBeUndefined();
    const bad = recorder(() => new Response('quota', { status: 402 }));
    await expect(cartesia('k', undefined, bad.f).speak('v', 'x', 1)).rejects.toMatchObject({ status: 402 });
  });
});
