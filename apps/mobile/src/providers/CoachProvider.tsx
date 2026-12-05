import * as SecureStore from 'expo-secure-store';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useRepositories } from '../db/RepositoriesProvider';
import { CoachError, httpCoach, registerDevice, type CoachClient } from './coach';
import { httpVoice, type VoiceClient } from './voice';

const TOKEN_KEY = 'sada.deviceToken';
/** Pre-filled server address, if the build sets one (not a secret). */
export const DEFAULT_PROXY_URL = (process.env.EXPO_PUBLIC_PROXY_URL ?? '').replace(/\/+$/, '');

export interface CoachValue {
  status: 'loading' | 'unset' | 'ready';
  client: CoachClient | null;
  /** The cloned voice goes through the same proxy and device token (Phase 6). */
  voice: VoiceClient | null;
  url: string | null;
  connect(url: string, invite: string): Promise<void>;
  disconnect(): Promise<void>;
  reload(): Promise<void>;
}

const Ctx = createContext<CoachValue | null>(null);

export function useCoach(): CoachValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useCoach outside CoachProvider');
  return v;
}

/** For tests: a fixed coach (or none). */
export function CoachValueProvider({ value, children }: { value: CoachValue; children: ReactNode }) {
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function normaliseUrl(url: string): string | null {
  const u = url.trim().replace(/\/+$/, '');
  return /^https:\/\/[^\s/]+(\/[^\s]*)?$/i.test(u) ? u : null;
}

/** Holds the proxy address (settings) and this phone's device token (SecureStore). */
export function CoachProvider({ children }: { children: ReactNode }) {
  const repos = useRepositories();
  const [state, setState] = useState<{ url: string | null; token: string | null } | null>(null);

  const read = useCallback(
    () => Promise.all([repos.settings.get('coach_url'), SecureStore.getItemAsync(TOKEN_KEY).catch(() => null)]),
    [repos],
  );

  const reload = useCallback(async () => {
    const [url, token] = await read();
    setState({ url, token });
  }, [read]);

  useEffect(() => {
    let alive = true;
    void read().then(([url, token]) => alive && setState({ url, token }));
    return () => {
      alive = false;
    };
  }, [read]);

  const connect = useCallback(
    async (rawUrl: string, invite: string) => {
      const url = normaliseUrl(rawUrl);
      if (!url) throw new CoachError('bad_request');
      const token = await registerDevice(url, invite.trim());
      await SecureStore.setItemAsync(TOKEN_KEY, token);
      await repos.settings.set('coach_url', url);
      setState({ url, token });
    },
    [repos],
  );

  const disconnect = useCallback(async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY).catch(() => undefined);
    setState((s) => ({ url: s?.url ?? null, token: null }));
  }, []);

  const value = useMemo<CoachValue>(() => {
    const ready = !!state?.url && !!state.token;
    return {
      status: !state ? 'loading' : ready ? 'ready' : 'unset',
      client: ready ? httpCoach(state!.url!, state!.token!) : null,
      voice: ready ? httpVoice(state!.url!, state!.token!) : null,
      url: state?.url ?? null,
      connect,
      disconnect,
      reload,
    };
  }, [state, connect, disconnect, reload]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
