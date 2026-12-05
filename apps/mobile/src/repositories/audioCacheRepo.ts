import type { Db, RepoDeps } from '../db/types';

export interface CachedClip {
  key: string;
  path: string;
  bytes: number | null;
}

/** Index of synthesised voice clips (F-20); the audio itself lives in files. */
export function createAudioCacheRepo(db: Db, deps: Pick<RepoDeps, 'now'>) {
  return {
    async get(key: string): Promise<CachedClip | null> {
      return db.getFirstAsync<CachedClip>('SELECT key, path, bytes FROM audio_cache WHERE key = ?', [key]);
    },
    async put(key: string, path: string, bytes: number): Promise<void> {
      await db.runAsync(
        `INSERT INTO audio_cache (key, path, bytes, created_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET path = excluded.path, bytes = excluded.bytes, created_at = excluded.created_at`,
        [key, path, bytes, deps.now()],
      );
    },
    async remove(key: string): Promise<void> {
      await db.runAsync('DELETE FROM audio_cache WHERE key = ?', [key]);
    },
    async clear(): Promise<void> {
      await db.runAsync('DELETE FROM audio_cache', []);
    },
  };
}

export type AudioCacheRepo = ReturnType<typeof createAudioCacheRepo>;
