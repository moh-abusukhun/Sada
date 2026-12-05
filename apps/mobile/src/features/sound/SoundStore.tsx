import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { ar } from '../../copy/ar';
import { useRepositories } from '../../db/RepositoriesProvider';
import {
  clampSleepOff,
  loopName,
  sleepOffAt,
  soundGain,
  type Beat,
  type Carrier,
  type SoundType,
} from '../../domain/sound';
import type { Repositories } from '../../repositories';
import { SETTINGS } from '../../repositories/settingsRepo';
import { useKeepAwakeWhile } from '../../services/keepAwake';
import { startLoop, type LoopHandle } from '../../services/soundPlayer';

export interface SoundPrefs {
  beat: Beat;
  carrier: Carrier;
  volume: number;
  sleepOffMin: number;
}

export interface SoundValue {
  /** What is playing now. Always 'off' at launch: nothing restarts on its own. */
  type: SoundType;
  prefs: SoundPrefs;
  /** When the sleep-off timer stops the sound, or null when silent. */
  endsAt: number | null;
  /** The user picked binaural beats and has not confirmed headphones yet. */
  awaitingHeadphones: boolean;
  message: string | null;
  setType(t: SoundType): void;
  setPrefs(patch: Partial<SoundPrefs>): void;
  confirmHeadphones(): void;
  /** Re-reads saved preferences and stops the sound (after import or delete all). */
  reload(): Promise<void>;
}

const Ctx = createContext<SoundValue | null>(null);
const DEFAULTS = SETTINGS.sound.default;

/**
 * Session sound (F-19). One looping player at a time, at the prototype's
 * capped gain; stops after the sleep-off timer (≤ 60 min) and whenever the
 * app leaves the screen, so nothing plays unattended. The screen stays on
 * while it plays (Expo Go cannot play in the background).
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  const repos = useRepositories();
  const [type, setTypeState] = useState<SoundType>('off');
  const [prefs, setPrefsState] = useState<SoundPrefs>({
    beat: DEFAULTS.beat,
    carrier: DEFAULTS.carrier,
    volume: DEFAULTS.volume,
    sleepOffMin: DEFAULTS.sleepOffMin,
  });
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [awaitingHeadphones, setAwaiting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const headphonesOk = useRef(false);
  const loaded = useRef(false);
  // A change made before the saved preferences arrive wins over them.
  const touched = useRef(false);
  const handle = useRef<LoopHandle | null>(null);

  const stop = useCallback((msg: string | null = null) => {
    setTypeState('off');
    setStartedAt(null);
    setAwaiting(false);
    setMessage(msg);
  }, []);

  const load = useCallback(async () => {
    setPrefsState(await readPrefs(repos));
    loaded.current = true;
  }, [repos]);

  useEffect(() => {
    let alive = true;
    readPrefs(repos)
      .then((p) => {
        if (!alive) return;
        if (!touched.current) setPrefsState(p);
        loaded.current = true;
      })
      .catch(() => {
        loaded.current = true;
      });
    return () => {
      alive = false;
    };
  }, [repos]);

  // Save preferences (never the playing state) once they have been read.
  useEffect(() => {
    if (!loaded.current) return;
    void repos.settings.set('sound', { ...prefs, type: 'off' }).catch(() => undefined);
  }, [prefs, repos]);

  const play = useCallback((t: Exclude<SoundType, 'off'>) => {
    setTypeState(t);
    setStartedAt((s) => s ?? Date.now());
    setAwaiting(false);
    setMessage(null);
  }, []);

  const setType = useCallback(
    (t: SoundType) => {
      if (t === 'off') return stop();
      if (t === 'beat' && !headphonesOk.current) {
        // Headphone notice first (brief); anything already playing stops.
        setTypeState('off');
        setStartedAt(null);
        setMessage(null);
        setAwaiting(true);
        return;
      }
      play(t);
    },
    [play, stop],
  );

  const confirmHeadphones = useCallback(() => {
    headphonesOk.current = true;
    play('beat');
  }, [play]);

  const setPrefs = useCallback((patch: Partial<SoundPrefs>) => {
    touched.current = true;
    loaded.current = true;
    setPrefsState((p) => {
      const next = { ...p, ...patch };
      next.sleepOffMin = clampSleepOff(next.sleepOffMin);
      return next;
    });
  }, []);

  // The player: restarted when the loop changes, stopped when silent.
  const name = type === 'off' ? null : loopName(type, prefs.beat, prefs.carrier);
  useEffect(() => {
    if (!name) return;
    // Starts silent; the volume effect below sets the capped gain right after.
    const h = startLoop(name, 0);
    if (!h) {
      const id = setTimeout(() => stop(ar.sound.failed), 0);
      return () => clearTimeout(id);
    }
    handle.current = h;
    return () => {
      h.stop();
      if (handle.current === h) handle.current = null;
    };
  }, [name, stop]);

  const gain = soundGain(type, prefs.volume);
  useEffect(() => {
    handle.current?.setVolume(gain);
  }, [gain, name]);

  // Sleep-off timer.
  const endsAt = type !== 'off' && startedAt != null ? sleepOffAt(startedAt, prefs.sleepOffMin) : null;
  useEffect(() => {
    if (endsAt == null) return;
    const id = setTimeout(() => stop(), Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(id);
  }, [endsAt, stop]);

  // Leaving the screen ends the sound; coming back after the timer also does.
  const playing = type !== 'off';
  useEffect(() => {
    if (!playing) return;
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'background') stop(ar.sound.stoppedAway);
      else if (next === 'active' && endsAt != null && Date.now() >= endsAt) stop();
    });
    return () => sub.remove();
  }, [playing, endsAt, stop]);

  useKeepAwakeWhile(playing, 'sada-sound');

  const reload = useCallback(async () => {
    stop();
    await load();
  }, [load, stop]);

  const value = useMemo<SoundValue>(
    () => ({ type, prefs, endsAt, awaitingHeadphones, message, setType, setPrefs, confirmHeadphones, reload }),
    [type, prefs, endsAt, awaitingHeadphones, message, setType, setPrefs, confirmHeadphones, reload],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

async function readPrefs(repos: Repositories): Promise<SoundPrefs> {
  const s = await repos.settings.get('sound');
  return { beat: s.beat, carrier: s.carrier, volume: s.volume, sleepOffMin: clampSleepOff(s.sleepOffMin) };
}

export function useSound(): SoundValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSound outside SoundProvider');
  return v;
}
