import { createApp } from './app';
import { anthropicClaude } from './claude';
import { durableLimiter, memoryLimiter } from './rateLimit';

export { RateLimiterObject } from './rateLimit';

const fallbackLimiter = memoryLimiter();

export default createApp({
  claude: (env) => anthropicClaude(env.ANTHROPIC_API_KEY, env.CLAUDE_MODEL || undefined),
  limiter: (env) => (env.RATE_LIMITER ? durableLimiter(env.RATE_LIMITER) : fallbackLimiter),
});
