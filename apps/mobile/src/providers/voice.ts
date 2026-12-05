import { ErrorResponse, SpeakRequest, VoiceStatus, type ErrorCode } from '@sada/shared';
import { fetch as expoFetch } from 'expo/fetch';
import { CoachError } from './coach';

/** ARCHITECTURE §8 `VoiceProvider` (app side): the cloned voice, through the Sada proxy. */
export interface VoiceClient {
  status(): Promise<VoiceStatus>;
  /** Uploads the recordings for cloning. `consent` must be the literal true (F-20). */
  clone(files: Blob[], consent: true): Promise<VoiceStatus>;
  /** MP3 bytes of one line in your voice. */
  speak(text: string): Promise<Uint8Array>;
  remove(): Promise<VoiceStatus>;
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

/** Voice errors reuse the coach's codes (same proxy, same messages). */
export { CoachError as VoiceError };

async function errorOf(res: Response): Promise<CoachError> {
  const body = ErrorResponse.safeParse(await res.json().catch(() => null));
  const fallback: ErrorCode = res.status === 429 ? 'rate_limited' : res.status === 413 ? 'too_large' : 'upstream';
  return new CoachError(body.success ? body.data.error : fallback);
}

async function call(f: Fetch, url: string, init: RequestInit): Promise<Response> {
  let res: Response;
  try {
    res = await f(url, init);
  } catch {
    throw new CoachError('offline');
  }
  if (!res.ok) throw await errorOf(res);
  return res;
}

async function statusOf(res: Response): Promise<VoiceStatus> {
  const body = VoiceStatus.safeParse(await res.json().catch(() => null));
  if (!body.success) throw new CoachError('upstream');
  return body.data;
}

export function httpVoice(baseUrl: string, token: string, f: Fetch = expoFetch as unknown as Fetch): VoiceClient {
  const auth = { authorization: `Bearer ${token}` };
  return {
    async status() {
      return statusOf(await call(f, `${baseUrl}/v1/voice`, { headers: auth }));
    },
    async clone(files, consent) {
      const form = new FormData();
      form.append('consent', consent === true ? 'true' : 'false');
      files.forEach((file, i) => form.append('files', file, (file as { name?: string }).name ?? `recording-${i + 1}.m4a`));
      return statusOf(await call(f, `${baseUrl}/v1/voice`, { method: 'POST', headers: auth, body: form }));
    },
    async speak(text) {
      const res = await call(f, `${baseUrl}/v1/voice/speak`, {
        method: 'POST',
        headers: { ...auth, 'content-type': 'application/json' },
        body: JSON.stringify(SpeakRequest.parse({ text })),
      });
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (!bytes.length) throw new CoachError('upstream');
      return bytes;
    },
    async remove() {
      return statusOf(await call(f, `${baseUrl}/v1/voice`, { method: 'DELETE', headers: auth }));
    },
  };
}
