import type { VoiceClient } from '../providers/voice';
import type { AudioCacheRepo } from '../repositories/audioCacheRepo';
import { clearClips, clipKey, clipUri, writeClip } from './clipFiles';

/**
 * A line in your voice, from the cache if it is there (works offline),
 * otherwise synthesised once through the proxy and saved (ARCHITECTURE §4:
 * key = hash(voice, text)). Returns a playable file URI.
 */
export async function getClip(
  cache: AudioCacheRepo,
  client: VoiceClient | null,
  voiceTag: string,
  text: string,
): Promise<string> {
  const key = await clipKey(voiceTag, text);
  const hit = await cache.get(key);
  if (hit) {
    const uri = clipUri(hit.path);
    if (uri) return uri;
    await cache.remove(key);
  }
  if (!client) throw new Error('offline');
  const bytes = await client.speak(text);
  const uri = await writeClip(key, bytes);
  await cache.put(key, uri, bytes.length);
  return uri;
}

/** Forgets every clip: files and index. */
export async function clearVoiceCache(cache: AudioCacheRepo): Promise<void> {
  clearClips();
  await cache.clear();
}
