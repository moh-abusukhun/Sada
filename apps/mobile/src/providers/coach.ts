import {
  ChatRequest,
  DeviceResponse,
  ErrorResponse,
  GenerateRequest,
  GenerateResponse,
  parseSse,
  type ChatMessage,
  type ErrorCode,
} from '@sada/shared';
import { fetch as streamingFetch } from 'expo/fetch';

/** Why the coach could not answer. `not_set_up` and `offline` are decided on the phone. */
export type CoachErrorCode = ErrorCode | 'not_set_up' | 'offline';
export class CoachError extends Error {
  constructor(readonly code: CoachErrorCode) {
    super(code);
  }
}

/** ARCHITECTURE §8 `CoachProvider`: the app's only way to Claude, through the Sada proxy. */
export interface CoachClient {
  generate(req: GenerateRequest): Promise<string>;
  /** Streams the reply; resolves with the full text. */
  chat(req: ChatRequest, onText: (soFar: string) => void, signal?: AbortSignal): Promise<string>;
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

async function errorOf(res: Response): Promise<CoachError> {
  const body = ErrorResponse.safeParse(await res.json().catch(() => null));
  return new CoachError(body.success ? body.data.error : res.status === 429 ? 'rate_limited' : 'upstream');
}

async function call(f: Fetch, url: string, init: RequestInit): Promise<Response> {
  try {
    return await f(url, init);
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new CoachError('offline');
  }
}

/** Exchanges the invite code for this phone's device token. */
export async function registerDevice(baseUrl: string, invite: string, f: Fetch = streamingFetch as Fetch) {
  const res = await call(f, `${baseUrl}/v1/device`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ invite }),
  });
  if (!res.ok) throw await errorOf(res);
  const body = DeviceResponse.safeParse(await res.json().catch(() => null));
  if (!body.success) throw new CoachError('upstream');
  return body.data.token;
}

export function httpCoach(baseUrl: string, token: string, f: Fetch = streamingFetch as Fetch): CoachClient {
  const headers = { 'content-type': 'application/json', authorization: `Bearer ${token}` };
  return {
    async generate(req) {
      const res = await call(f, `${baseUrl}/v1/coach/generate`, {
        method: 'POST',
        headers,
        body: JSON.stringify(GenerateRequest.parse(req)),
      });
      if (!res.ok) throw await errorOf(res);
      const body = GenerateResponse.safeParse(await res.json().catch(() => null));
      if (!body.success) throw new CoachError('upstream');
      return body.data.text.trim();
    },

    async chat(req, onText, signal) {
      const res = await call(f, `${baseUrl}/v1/coach/chat`, {
        method: 'POST',
        headers,
        body: JSON.stringify(ChatRequest.parse(req)),
        signal,
      });
      if (!res.ok) throw await errorOf(res);
      if (!res.body) throw new CoachError('upstream');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let text = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const parsed = parseSse(buffer);
        buffer = parsed.rest;
        for (const e of parsed.events) {
          if (e.type === 'text') {
            text += e.text;
            onText(text);
          } else if (e.type === 'error') throw new CoachError(e.error);
          else if (e.type === 'done') return text.trim();
        }
      }
      if (!text) throw new CoachError('upstream');
      return text.trim();
    },
  };
}

export type { ChatMessage };
