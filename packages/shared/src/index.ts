import { z } from 'zod';

/**
 * Contracts between the Sada app and the Sada proxy (ARCHITECTURE §8).
 * The proxy validates every request with these; the app builds requests with them.
 */

/** Longest single free-text field the proxy accepts. */
export const MAX_FIELD = 2_000;
/** Longest notebook context (habits, affirmations, last days). */
export const MAX_CONTEXT = 12_000;
/** Longest chat message. */
export const MAX_MESSAGE = 4_000;
/** The coach sees at most this many messages (the prototype kept 12). */
export const MAX_CHAT_MESSAGES = 12;

const field = z.string().max(MAX_FIELD);
const optional = field.optional();

export const DeviceRequest = z.object({ invite: z.string().min(1).max(200) });
export const DeviceResponse = z.object({ token: z.string() });

/** One-shot generations; the proxy owns each prompt, the app sends only fields. */
export const GenerateRequest = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ifthen'), wish: field.min(1), obstacle: optional }),
  z.object({ kind: z.literal('viz_script'), task: optional, obstacle: optional, plan: optional }),
  z.object({ kind: z.literal('affirmations'), wish: optional, obstacle: optional }),
  z.object({ kind: z.literal('daydream'), wish: optional }),
  z.object({ kind: z.literal('bedtime_question'), context: z.string().max(MAX_CONTEXT).optional() }),
  z.object({ kind: z.literal('patterns'), context: z.string().min(1).max(MAX_CONTEXT) }),
]);
export type GenerateRequest = z.infer<typeof GenerateRequest>;
export type GenerateKind = GenerateRequest['kind'];
export const GenerateResponse = z.object({ text: z.string() });

export const ChatMessage = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(MAX_MESSAGE),
});
export type ChatMessage = z.infer<typeof ChatMessage>;
export const ChatRequest = z.object({
  messages: z
    .array(ChatMessage)
    .min(1)
    .max(MAX_CHAT_MESSAGES)
    .refine((m) => m[0].role === 'user' && m[m.length - 1].role === 'user', 'must start and end with the user'),
  /** Habits and recent days, only when the user allowed it. */
  context: z.string().max(MAX_CONTEXT).optional(),
});
export type ChatRequest = z.infer<typeof ChatRequest>;

export const ERROR_CODES = ['bad_request', 'unauthorized', 'rate_limited', 'upstream', 'refused', 'too_large'] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];
export const ErrorResponse = z.object({ error: z.enum(ERROR_CODES) });

/**
 * Chat streams as server-sent events: `data: {"t":"…"}` per piece of text,
 * then `event: done`, or `event: error` with `{"error": code}`.
 */
export type SseEvent = { type: 'text'; text: string } | { type: 'done' } | { type: 'error'; error: ErrorCode };

/** Splits a growing SSE buffer into complete events and the unfinished rest. */
export function parseSse(buffer: string): { events: SseEvent[]; rest: string } {
  const events: SseEvent[] = [];
  const blocks = buffer.split('\n\n');
  const rest = blocks.pop() ?? '';
  for (const block of blocks) {
    let name = 'message';
    let data = '';
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) name = line.slice(6).trim();
      else if (line.startsWith('data:')) data += line.slice(5).trim();
    }
    try {
      const json = data ? JSON.parse(data) : {};
      if (name === 'done') events.push({ type: 'done' });
      else if (name === 'error') {
        const parsed = ErrorResponse.safeParse(json);
        events.push({ type: 'error', error: parsed.success ? parsed.data.error : 'upstream' });
      } else if (typeof json.t === 'string') events.push({ type: 'text', text: json.t });
    } catch {
      // A malformed block is skipped rather than ending the stream.
    }
  }
  return { events, rest };
}

export function sseText(text: string): string {
  return `data: ${JSON.stringify({ t: text })}\n\n`;
}
export const SSE_DONE = 'event: done\ndata: {}\n\n';
export function sseError(error: ErrorCode): string {
  return `event: error\ndata: ${JSON.stringify({ error })}\n\n`;
}
