import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from 'react';

/** Only one guided session plays at a time (prototype `stopAll`). */
const PlayersContext = createContext<{
  active: string | null;
  setActive: Dispatch<SetStateAction<string | null>>;
} | null>(null);

export function PlayersProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<string | null>(null);
  return <PlayersContext.Provider value={{ active, setActive }}>{children}</PlayersContext.Provider>;
}

export interface PlayerState {
  playing: boolean;
  /** True while lines are read in your voice ("استمع"). */
  listening: boolean;
  /** Current line, or -1 when stopped. */
  index: number;
  start: () => void;
  /** Reads each line with `playLine` (which resolves when the line ends), then finishes like `start`. */
  listen: (playLine: (i: number) => Promise<void>) => Promise<void>;
  stop: () => void;
}

/**
 * Advances one line every `paceMs`; after the last line it stops and calls
 * `onDone` (marks the session done for today). In voice mode the lines advance
 * as each clip ends (prototype `listenPl`).
 */
export function usePlayer(id: string, lineCount: number, paceMs: number, onDone: () => void): PlayerState {
  const ctx = useContext(PlayersContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayersProvider');
  const { active, setActive } = ctx;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [voiceIndex, setVoiceIndex] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const run = useRef(0);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  const isActive = active === id;
  const listening = isActive && voiceIndex != null;
  const playing = isActive && (startedAt != null || voiceIndex != null);

  useEffect(() => {
    if (!playing || startedAt == null) return;
    const id2 = setInterval(() => {
      const n = Date.now();
      if (n - startedAt >= lineCount * paceMs) {
        clearInterval(id2);
        setStartedAt(null);
        setActive((a) => (a === id ? null : a));
        onDoneRef.current();
      } else setNow(n);
    }, 250);
    return () => clearInterval(id2);
  }, [playing, startedAt, lineCount, paceMs, setActive, id]);

  // Another session started: a voice run here ends (its clip is stopped by the Player).
  useEffect(() => {
    if (!isActive) run.current += 1;
  }, [isActive]);

  // Stop if this card unmounts while playing.
  useEffect(
    () => () => {
      run.current += 1;
      setActive((a) => (a === id ? null : a));
    },
    [setActive, id],
  );

  const start = useCallback(() => {
    run.current += 1;
    const n = Date.now();
    setVoiceIndex(null);
    setNow(n);
    setStartedAt(n);
    setActive(id);
  }, [id, setActive]);

  const stop = useCallback(() => {
    run.current += 1;
    setStartedAt(null);
    setVoiceIndex(null);
    setActive((a) => (a === id ? null : a));
  }, [id, setActive]);

  const listen = useCallback(
    async (playLine: (i: number) => Promise<void>) => {
      const mine = ++run.current;
      setStartedAt(null);
      setVoiceIndex(0);
      setActive(id);
      const end = () => {
        setVoiceIndex(null);
        setActive((a) => (a === id ? null : a));
      };
      try {
        for (let i = 0; i < lineCount; i++) {
          if (run.current !== mine) return;
          setVoiceIndex(i);
          await playLine(i);
        }
      } catch (e) {
        if (run.current === mine) end();
        throw e;
      }
      if (run.current !== mine) return;
      end();
      onDoneRef.current();
    },
    [id, lineCount, setActive],
  );

  const index = !playing
    ? -1
    : voiceIndex != null
      ? voiceIndex
      : startedAt != null
        ? Math.min(lineCount - 1, Math.floor((now - startedAt) / paceMs))
        : -1;
  return { playing, listening, index, start, listen, stop };
}
