import * as Crypto from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Where synthesised voice clips live on the phone (F-20): one MP3 per line in
 * the app's documents folder, named by a hash of the voice and the text.
 * Native-only; tests replace this module.
 */
const dir = () => new Directory(Paths.document, 'audio-cache');

export async function clipKey(voiceTag: string, text: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${voiceTag}\n${text}`);
}

/** The clip's file URI if it is still on disk. */
export function clipUri(path: string): string | null {
  try {
    const f = new File(path);
    return f.exists ? f.uri : null;
  } catch {
    return null;
  }
}

export async function writeClip(key: string, bytes: Uint8Array): Promise<string> {
  const d = dir();
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  const f = new File(d, `${key}.mp3`);
  await f.write(bytes);
  return f.uri;
}

/** Deletes every cached clip (delete voice, delete everything). */
export function clearClips(): void {
  try {
    const d = dir();
    if (d.exists) d.delete();
  } catch {
    // Nothing to delete.
  }
}
