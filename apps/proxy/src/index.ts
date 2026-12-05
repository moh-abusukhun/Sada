import { createApp } from './app';
import { anthropicClaude } from './claude';
import { durableLimiter, memoryLimiter } from './rateLimit';
import { durableVoiceStore, memoryVoiceStore, voiceProvider } from './voice';

export { RateLimiterObject } from './rateLimit';
export { VoiceRegistryObject } from './voice';

const fallbackLimiter = memoryLimiter();
const fallbackVoices = memoryVoiceStore();

export default createApp({
  claude: (env) => anthropicClaude(env.ANTHROPIC_API_KEY, env.CLAUDE_MODEL || undefined),
  limiter: (env) => (env.RATE_LIMITER ? durableLimiter(env.RATE_LIMITER) : fallbackLimiter),
  voice: (env) => voiceProvider(env.VOICE_PROVIDER, env.VOICE_API_KEY, env.VOICE_MODEL),
  voices: (env) => (env.VOICE_REGISTRY ? durableVoiceStore(env.VOICE_REGISTRY) : fallbackVoices),
});
