import Anthropic from '@anthropic-ai/sdk';

export interface ClaudeRequest {
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  /** Thinking depth; short answers use `low`. */
  effort: 'low' | 'medium';
}

export class ClaudeRefused extends Error {}

/** The proxy's only way to reach Claude, so tests can replace it. */
export interface Claude {
  complete(req: ClaudeRequest): Promise<string>;
  stream(req: ClaudeRequest, onText: (text: string) => void, signal?: AbortSignal): Promise<void>;
}

/** Default model: decision note 0004 (owner-approved). Override with CLAUDE_MODEL. */
export const DEFAULT_MODEL = 'claude-sonnet-5-5';
/** Room for adaptive thinking plus the answer; the prompts keep answers short. */
const MAX_TOKENS = 16_000;

export function anthropicClaude(apiKey: string, model = DEFAULT_MODEL): Claude {
  const client = new Anthropic({ apiKey });
  const params = (req: ClaudeRequest) => ({
    model,
    max_tokens: MAX_TOKENS,
    system: req.system,
    messages: req.messages,
    output_config: { effort: req.effort },
    // If a safety classifier declines, the API retries on a fallback model it picks.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default' as const,
  });
  const textOf = (msg: Anthropic.Beta.BetaMessage) => {
    if (msg.stop_reason === 'refusal') throw new ClaudeRefused();
    return msg.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('')
      .trim();
  };
  return {
    async complete(req) {
      const stream = client.beta.messages.stream(params(req));
      return textOf(await stream.finalMessage());
    },
    async stream(req, onText, signal) {
      const stream = client.beta.messages.stream(params(req), { signal });
      for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') onText(event.delta.text);
      }
      const final = await stream.finalMessage();
      if (final.stop_reason === 'refusal') throw new ClaudeRefused();
    },
  };
}
