import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRepositories } from '../../db/RepositoriesProvider';
import {
  FLASH_FRAMES,
  FLASH_OPACITY,
  STATIC_OPACITY,
  firstFlashDelay,
  nextFlashAt,
  pickMessage,
} from '../../domain/hidden';
import type { DayKey } from '../../domain/time';
import type { Repositories } from '../../repositories';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useToday } from '../../hooks/useToday';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';

/** Name of the daily total in the `counter` table. */
export const HIDDEN_VISUAL_COUNTER = 'hidden_visual';

export interface HiddenValue {
  on: boolean;
  setOn(on: boolean): Promise<void>;
  /** Messages shown since the app opened (prototype `subN`). */
  sessionCount: number;
  /** Messages shown today (04:00 rollover), kept in the database. */
  todayCount: number;
  recordShown(): void;
  reload(): Promise<void>;
}

const Ctx = createContext<HiddenValue | null>(null);

/** F-21 switch and counters; the overlay itself lives in the tabs layout. */
export function HiddenMessagesProvider({ children }: { children: ReactNode }) {
  const repos = useRepositories();
  const { dayKey } = useToday();
  const [on, setOnState] = useState(false);
  const [sessionCount, setSession] = useState(0);
  const [todayCount, setToday] = useState(0);
  // A tap on the switch before the first read finishes must not be undone by it.
  const touched = useRef(false);

  const reload = useCallback(async () => {
    const r = await readHidden(repos, dayKey);
    setOnState(r.on);
    setToday(r.today);
  }, [repos, dayKey]);

  useEffect(() => {
    let alive = true;
    readHidden(repos, dayKey)
      .then((r) => {
        if (!alive) return;
        if (!touched.current) setOnState(r.on);
        setToday(r.today);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [repos, dayKey]);

  const setOn = useCallback(
    async (v: boolean) => {
      touched.current = true;
      setOnState(v);
      await repos.settings.set('hidden_visual', v);
    },
    [repos],
  );

  const recordShown = useCallback(() => {
    setSession((n) => n + 1);
    repos.counters
      .increment(HIDDEN_VISUAL_COUNTER, dayKey)
      .then(setToday)
      .catch(() => undefined);
  }, [repos, dayKey]);

  const value = useMemo(
    () => ({ on, setOn, sessionCount, todayCount, recordShown, reload }),
    [on, setOn, sessionCount, todayCount, recordShown, reload],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

async function readHidden(repos: Repositories, dayKey: DayKey) {
  const [on, today] = await Promise.all([
    repos.settings.get('hidden_visual'),
    repos.counters.get(HIDDEN_VISUAL_COUNTER, dayKey),
  ]);
  return { on, today };
}

export function useHidden(): HiddenValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useHidden outside HiddenMessagesProvider');
  return v;
}

interface Shown {
  text: string;
  opacity: number;
}

/**
 * Prototype `subTick`: while the switch is on, one of the user's own
 * affirmations appears at 38 % of the screen height for three frames at 0.32
 * opacity, then the next one 15–35 s later. With reduced motion it is faint
 * static text (0.07) that changes on the same schedule. Hidden from screen
 * readers and never touchable.
 */
export function HiddenOverlay({ items }: { items: readonly string[] }) {
  const { colors } = useTheme();
  const { on, recordShown } = useHidden();
  const reduced = useReducedMotion();
  const [shown, setShown] = useState<Shown | null>(null);
  const itemsRef = useRef(items);
  const recordRef = useRef(recordShown);
  const lastShownAt = useRef<number | null>(null);
  useEffect(() => {
    itemsRef.current = items;
    recordRef.current = recordShown;
  });

  const active = on && items.length > 0;
  useEffect(() => {
    if (!active) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame: number | undefined;
    const tick = () => {
      const now = Date.now();
      const text = pickMessage(itemsRef.current);
      if (text != null) {
        lastShownAt.current = now;
        setShown({ text, opacity: reduced ? STATIC_OPACITY : FLASH_OPACITY });
        recordRef.current();
        if (!reduced) {
          let n = 0;
          const step = () => {
            n += 1;
            if (n >= FLASH_FRAMES) setShown((s) => (s ? { ...s, opacity: 0 } : s));
            else frame = requestAnimationFrame(step);
          };
          frame = requestAnimationFrame(step);
        }
      }
      timer = setTimeout(tick, nextFlashAt(now) - now);
    };
    timer = setTimeout(tick, firstFlashDelay(Date.now(), lastShownAt.current));
    return () => {
      if (timer) clearTimeout(timer);
      if (frame != null) cancelAnimationFrame(frame);
      setShown(null);
    };
  }, [active, reduced]);

  if (!shown) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.overlay}
      testID="hidden-message"
    >
      <T style={[styles.text, { color: colors.ink, opacity: shown.opacity }]}>{shown.text}</T>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 0, right: 0, top: '38%', paddingHorizontal: 24, zIndex: 5 },
  text: { fontFamily: 'ReemKufi_700Bold', fontSize: 24, lineHeight: 34, textAlign: 'center' },
});
