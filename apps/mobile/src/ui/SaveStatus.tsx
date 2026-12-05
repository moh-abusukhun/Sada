import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

export type SaveState = 'ok' | 'saving' | 'err';

interface SaveStatusValue {
  state: SaveState;
  /** Wraps a write so the header shows "saving…" and then the result. */
  track: <T>(p: Promise<T>) => Promise<T>;
}

const Ctx = createContext<SaveStatusValue | null>(null);

export function SaveStatusProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SaveState>('ok');
  const inFlight = useRef(0);
  const failed = useRef(false);
  const track = useCallback(<T,>(p: Promise<T>) => {
    inFlight.current++;
    setState('saving');
    return p.then(
      (v) => {
        if (--inFlight.current === 0) {
          setState(failed.current ? 'err' : 'ok');
          failed.current = false;
        }
        return v;
      },
      (e) => {
        failed.current = true;
        if (--inFlight.current === 0) {
          setState('err');
          failed.current = false;
        }
        throw e;
      },
    );
  }, []);
  const value = useMemo(() => ({ state, track }), [state, track]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSaveStatus(): SaveStatusValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useSaveStatus must be used inside SaveStatusProvider');
  return v;
}
