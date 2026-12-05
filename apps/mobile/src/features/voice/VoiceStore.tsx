import type { VoiceProviderName, VoiceStatus } from '@sada/shared';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRepositories } from '../../db/RepositoriesProvider';
import { CoachError } from '../../providers/coach';
import { useCoach } from '../../providers/CoachProvider';
import type { Repositories } from '../../repositories';
import { clearVoiceCache, getClip } from '../../services/voiceCache';

/**
 * - unset: the coach server isn't connected (the voice goes through it)
 * - off: the server has no voice provider configured
 * - none: no cloned voice yet
 * - ready: a voice exists (or was known, and its saved clips play offline)
 */
export type VoiceState = 'unset' | 'loading' | 'off' | 'none' | 'ready' | 'error';

export interface VoiceValue {
  state: VoiceState;
  provider: VoiceProviderName | null;
  /** The server could not be reached; only saved clips can play. */
  offline: boolean;
  refresh(): Promise<void>;
  create(files: Blob[]): Promise<void>;
  remove(): Promise<void>;
  /** File URI of `text` in your voice (cached, else synthesised once). */
  clip(text: string): Promise<string>;
}

const Ctx = createContext<VoiceValue | null>(null);

interface Saved {
  tag: string | null;
  provider: VoiceProviderName | null;
}

async function readSaved(repos: Repositories): Promise<Saved> {
  const [tag, provider] = await Promise.all([repos.settings.get('voice_id'), repos.settings.get('voice_provider')]);
  return { tag, provider };
}

/** F-20: your cloned voice, its status and its clip cache. */
export function VoiceStoreProvider({ children }: { children: ReactNode }) {
  const repos = useRepositories();
  const { voice: client } = useCoach();
  const [state, setState] = useState<VoiceState>('loading');
  const [saved, setSaved] = useState<Saved>({ tag: null, provider: null });
  const [offline, setOffline] = useState(false);
  const savedRef = useRef(saved);
  useEffect(() => {
    savedRef.current = saved;
  });

  /** Keeps the phone's record in step with the server; a new or deleted voice empties the cache. */
  const apply = useCallback(
    async (s: VoiceStatus | 'off') => {
      const prev = await readSaved(repos);
      const next: Saved = s !== 'off' && s.status === 'ready' ? { tag: s.tag, provider: s.provider } : { tag: null, provider: null };
      if (prev.tag !== next.tag) {
        if (prev.tag) await clearVoiceCache(repos.audioCache);
        await repos.settings.set('voice_id', next.tag);
        await repos.settings.set('voice_provider', next.provider);
      }
      setSaved(next);
      setOffline(false);
      setState(s === 'off' ? 'off' : s.status === 'ready' ? 'ready' : 'none');
    },
    [repos],
  );

  const check = useCallback(async () => {
    const local = await readSaved(repos);
    if (!client) return { local, status: null as VoiceStatus | 'off' | null, error: null as unknown };
    try {
      return { local, status: await client.status(), error: null };
    } catch (e) {
      if (e instanceof CoachError && e.code === 'voice_off') return { local, status: 'off' as const, error: null };
      return { local, status: null, error: e };
    }
  }, [client, repos]);

  const settle = useCallback(
    async (r: Awaited<ReturnType<typeof check>>) => {
      if (r.status) return apply(r.status);
      setSaved(r.local);
      if (r.local.tag) {
        // Known voice, server unreachable (or disconnected): saved clips still play.
        setOffline(true);
        setState('ready');
      } else setState(client ? 'error' : 'unset');
    },
    [apply, client],
  );

  useEffect(() => {
    let alive = true;
    void check().then((r) => {
      if (alive) void settle(r);
    });
    return () => {
      alive = false;
    };
  }, [check, settle]);

  const refresh = useCallback(async () => {
    setState('loading');
    await settle(await check());
  }, [check, settle]);

  const create = useCallback(
    async (files: Blob[]) => {
      if (!client) throw new CoachError('not_set_up');
      await apply(await client.clone(files, true));
    },
    [apply, client],
  );

  const remove = useCallback(async () => {
    if (!client) throw new CoachError('not_set_up');
    await apply(await client.remove());
    await clearVoiceCache(repos.audioCache);
  }, [apply, client, repos]);

  const clip = useCallback(
    async (text: string) => {
      const tag = savedRef.current.tag;
      if (!tag) throw new CoachError('no_voice');
      return getClip(repos.audioCache, client, tag, text);
    },
    [client, repos],
  );

  const value = useMemo<VoiceValue>(
    () => ({ state, provider: saved.provider, offline, refresh, create, remove, clip }),
    [state, saved.provider, offline, refresh, create, remove, clip],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useVoice(): VoiceValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useVoice outside VoiceStoreProvider');
  return v;
}
