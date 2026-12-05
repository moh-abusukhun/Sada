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
  /** Current line, or -1 when stopped. */
  index: number;
  start: () => void;
  stop: () => void;
}

/**
 * Advances one line every `paceMs`; after the last line it stops and calls
 * `onDone` (marks the session done for today).
 */
export function usePlayer(id: string, lineCount: number, paceMs: number, onDone: () => void): PlayerState {
  const ctx = useContext(PlayersContext);
  if (!ctx) throw new Error('usePlayer must be used inside PlayersProvider');
  const { active, setActive } = ctx;
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });

  const playing = active === id && startedAt != null;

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

  // Stop if this card unmounts while playing.
  useEffect(() => () => setActive((a) => (a === id ? null : a)), [setActive, id]);

  const start = useCallback(() => {
    const n = Date.now();
    setNow(n);
    setStartedAt(n);
    setActive(id);
  }, [id, setActive]);

  const stop = useCallback(() => {
    setStartedAt(null);
    setActive((a) => (a === id ? null : a));
  }, [id, setActive]);

  const index = playing && startedAt != null ? Math.min(lineCount - 1, Math.floor((now - startedAt) / paceMs)) : -1;
  return { playing, index, start, stop };
}
