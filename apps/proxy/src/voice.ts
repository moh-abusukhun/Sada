import type { VoiceProviderName } from '@sada/shared';

/**
 * ARCHITECTURE §8–9 `VoiceProvider`: cloning, synthesis and deletion behind one
 * interface, so switching between ElevenLabs and Cartesia is configuration.
 *
 * ⚠️ Request shapes follow each provider's API reference as of December 2026
 * (ElevenLabs `/v1/voices/add`, `/v1/text-to-speech/{id}`; Cartesia
 * `/voices/clone`, `/tts/bytes` with `Cartesia-Version: 2026-08-14`). The A/B
 * script (scripts/voice-ab) uses the same code, so it checks them for real
 * before the Worker is deployed.
 */
export interface VoiceProvider {
  readonly name: VoiceProviderName;
  /** Creates an instant clone from the recordings; returns the provider's voice id. */
  clone(files: File[], label: string): Promise<string>;
  /** MP3 audio of `text` in the voice. */
  speak(voiceId: string, text: string, speed: number): Promise<ArrayBuffer>;
  /** Deletes the voice at the provider. A voice that is already gone counts as deleted. */
  remove(voiceId: string): Promise<void>;
}

// Plain fields instead of parameter properties: scripts/voice-ab runs this file with Node's type stripping.
export class VoiceUpstreamError extends Error {
  readonly status: number;
  readonly detail: string;
  constructor(status: number, detail: string) {
    super(`voice provider ${status}`);
    this.status = status;
    this.detail = detail;
  }
}

type Fetch = typeof fetch;

async function check(res: Response): Promise<Response> {
  if (res.ok) return res;
  // The detail is kept for the A/B script's console; the Worker never logs it.
  throw new VoiceUpstreamError(res.status, (await res.text().catch(() => '')).slice(0, 500));
}

export const ELEVENLABS_DEFAULT_MODEL = 'eleven_multilingual_v2';

export function elevenLabs(apiKey: string, model = ELEVENLABS_DEFAULT_MODEL, f: Fetch = fetch): VoiceProvider {
  const base = 'https://api.elevenlabs.io/v1';
  const headers = { 'xi-api-key': apiKey };
  return {
    name: 'elevenlabs',
    async clone(files, label) {
      const form = new FormData();
      form.append('name', label);
      form.append('remove_background_noise', 'false');
      for (const file of files) form.append('files', file, file.name);
      const res = await check(await f(`${base}/voices/add`, { method: 'POST', headers, body: form }));
      const body = (await res.json()) as { voice_id?: string };
      if (!body.voice_id) throw new VoiceUpstreamError(502, 'no voice_id');
      return body.voice_id;
    },
    async speak(voiceId, text, speed) {
      const res = await check(
        await f(`${base}/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`, {
          method: 'POST',
          headers: { ...headers, 'content-type': 'application/json', accept: 'audio/mpeg' },
          body: JSON.stringify({ text, model_id: model, voice_settings: { speed } }),
        }),
      );
      return res.arrayBuffer();
    },
    async remove(voiceId) {
      const res = await f(`${base}/voices/${encodeURIComponent(voiceId)}`, { method: 'DELETE', headers });
      if (res.status !== 404) await check(res);
    },
  };
}

export const CARTESIA_DEFAULT_MODEL = 'sonic-3.6';
export const CARTESIA_VERSION = '2026-08-14';

export function cartesia(apiKey: string, model = CARTESIA_DEFAULT_MODEL, f: Fetch = fetch): VoiceProvider {
  const base = 'https://api.cartesia.ai';
  const headers = { authorization: `Bearer ${apiKey}`, 'cartesia-version': CARTESIA_VERSION };
  return {
    name: 'cartesia',
    async clone(files, label) {
      // Cartesia clones from one clip: the longest recording (the A/B script cuts a clean segment).
      const clip = [...files].sort((a, b) => b.size - a.size)[0];
      const form = new FormData();
      form.append('clip', clip, clip.name);
      form.append('name', label);
      form.append('language', 'ar');
      const res = await check(await f(`${base}/voices/clone`, { method: 'POST', headers, body: form }));
      const body = (await res.json()) as { id?: string };
      if (!body.id) throw new VoiceUpstreamError(502, 'no id');
      return body.id;
    },
    async speak(voiceId, text, speed) {
      const res = await check(
        await f(`${base}/tts/bytes`, {
          method: 'POST',
          headers: { ...headers, 'content-type': 'application/json' },
          body: JSON.stringify({
            model_id: model,
            transcript: text,
            voice: { mode: 'id', id: voiceId },
            language: 'ar',
            output_format: { container: 'mp3', sample_rate: 44100, bit_rate: 128000 },
            generation_config: { speed },
          }),
        }),
      );
      return res.arrayBuffer();
    },
    async remove(voiceId) {
      const res = await f(`${base}/voices/${encodeURIComponent(voiceId)}`, { method: 'DELETE', headers });
      if (res.status !== 404) await check(res);
    },
  };
}

export function voiceProvider(
  name: string | undefined,
  apiKey: string | undefined,
  model?: string,
  f: Fetch = fetch,
): VoiceProvider | null {
  if (!apiKey) return null;
  if (name === 'elevenlabs') return elevenLabs(apiKey, model || undefined, f);
  if (name === 'cartesia') return cartesia(apiKey, model || undefined, f);
  return null;
}

/* ---------- Which voice belongs to which device ---------- */

export interface StoredVoice {
  id: string;
  provider: VoiceProviderName;
}

/**
 * Server-side memory: device → voice id, and whether the owner's set-up voice
 * (`VOICE_ID`, created by the A/B script) was deleted from the app. Nothing
 * else about the voice or the recordings is kept.
 */
export interface VoiceStore {
  get(device: string): Promise<StoredVoice | null>;
  set(device: string, v: StoredVoice): Promise<void>;
  clear(device: string): Promise<void>;
  setupVoiceDeleted(): Promise<boolean>;
  markSetupVoiceDeleted(): Promise<void>;
}

/** Durable Object holding the voice map (one instance, few keys). */
export class VoiceRegistryObject {
  private state: DurableObjectState;
  constructor(state: DurableObjectState) {
    this.state = state;
  }

  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const key = url.searchParams.get('key');
    if (!key || !/^(device:[\w-]{1,100}|setup_deleted)$/.test(key)) return new Response('bad key', { status: 400 });
    if (req.method === 'GET') return Response.json({ value: (await this.state.storage.get(key)) ?? null });
    if (req.method === 'PUT') {
      await this.state.storage.put(key, await req.json());
      return Response.json({ ok: true });
    }
    if (req.method === 'DELETE') {
      await this.state.storage.delete(key);
      return Response.json({ ok: true });
    }
    return new Response('bad method', { status: 405 });
  }
}

export function durableVoiceStore(ns: DurableObjectNamespace): VoiceStore {
  const stub = () => ns.get(ns.idFromName('voices'));
  const call = async (method: string, key: string, body?: unknown) => {
    const res = await stub().fetch(`https://voices/?key=${encodeURIComponent(key)}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return (await res.json()) as { value?: unknown };
  };
  return {
    async get(device) {
      return ((await call('GET', `device:${device}`)).value as StoredVoice | null) ?? null;
    },
    async set(device, v) {
      await call('PUT', `device:${device}`, v);
    },
    async clear(device) {
      await call('DELETE', `device:${device}`);
    },
    async setupVoiceDeleted() {
      return (await call('GET', 'setup_deleted')).value === true;
    },
    async markSetupVoiceDeleted() {
      await call('PUT', 'setup_deleted', true);
    },
  };
}

/** In-memory store for tests and `wrangler dev`. */
export function memoryVoiceStore(): VoiceStore {
  const map = new Map<string, StoredVoice>();
  let setupDeleted = false;
  return {
    async get(d) {
      return map.get(d) ?? null;
    },
    async set(d, v) {
      map.set(d, v);
    },
    async clear(d) {
      map.delete(d);
    },
    async setupVoiceDeleted() {
      return setupDeleted;
    },
    async markSetupVoiceDeleted() {
      setupDeleted = true;
    },
  };
}
