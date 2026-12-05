import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { useRepositories } from '../../db/RepositoriesProvider';
import type { DayKey } from '../../domain/time';
import type { Affirmation } from '../../repositories/affirmationRepo';
import type { Capture } from '../../repositories/captureRepo';
import { emptyDay, type Day, type DayPatch } from '../../repositories/dayRepo';
import type { Habit } from '../../repositories/habitRepo';
import type { Hunch, HunchResult } from '../../repositories/hunchRepo';
import { useSaveStatus } from '../../ui/SaveStatus';

export interface HabitView extends Habit {
  /** Evidence count for today. */
  today: number;
  /** Days with at least one evidence (prototype `habitDays`). */
  days: number;
}

export interface TodayData {
  dayKey: DayKey;
  day: Day;
  previousQuestion: { date: DayKey; question: string } | null;
  habits: HabitView[];
  evidenceTotal: number;
  hunchesOpen: Hunch[];
  captures: Capture[];
  affirmations: Affirmation[];
  name: string;
}

export interface TodayActions {
  /** Text edits are debounced (900 ms, as in the prototype); pass `immediate` for state changes. */
  patchDay: (patch: DayPatch, opts?: { immediate?: boolean }) => void;
  flush: () => Promise<void>;
  /** Re-reads everything (e.g. after the settings screen changed the name). */
  reload: () => Promise<void>;
  setName: (name: string) => void;
  addHabit: (cue: string, action: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;
  addEvidence: (habitId: string, delta: 1 | -1) => Promise<void>;
  addHunch: (text: string, confidence: number) => Promise<void>;
  resolveHunch: (id: string, result: HunchResult) => Promise<void>;
  addCapture: (text: string) => Promise<void>;
  addAffirmation: (text: string) => Promise<void>;
  deleteAffirmation: (id: string) => Promise<void>;
}

const Ctx = createContext<{ data: TodayData | null; actions: TodayActions } | null>(null);

const DEBOUNCE_MS = 900;

/**
 * Today's data for the cards, loaded from SQLite for one day key (04:00
 * rollover). Edits update the screen at once and are written through the
 * repositories; the header shows the save state.
 */
export function TodayStoreProvider({ dayKey, children }: { dayKey: DayKey; children: ReactNode }) {
  const repos = useRepositories();
  const { track } = useSaveStatus();
  const [data, setData] = useState<TodayData | null>(null);

  const pending = useRef<{ key: DayKey; patch: DayPatch } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nameTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingName = useRef<string | null>(null);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const p = pending.current;
    pending.current = null;
    const writes: Promise<unknown>[] = [];
    if (p) writes.push(track(repos.days.patch(p.key, p.patch)));
    if (nameTimer.current) clearTimeout(nameTimer.current);
    nameTimer.current = null;
    if (pendingName.current != null) {
      const name = pendingName.current;
      pendingName.current = null;
      writes.push(track(repos.settings.set('name', name)));
    }
    await Promise.all(writes);
  }, [repos, track]);

  const load = useCallback(
    async (key: DayKey): Promise<TodayData> => {
      const [day, previousQuestion, habits, hunchesOpen, captures, affirmations, name] = await Promise.all([
        repos.days.get(key),
        repos.days.previousQuestion(key),
        repos.habits.listActive(),
        repos.hunches.listOpen(),
        repos.captures.listForDate(key),
        repos.affirmations.list(),
        repos.settings.get('name'),
      ]);
      const views = await Promise.all(
        habits.map(async (h) => ({
          ...h,
          today: await repos.evidence.get(h.id, key),
          days: await repos.evidence.daysPerformed(h.id),
        })),
      );
      return {
        dayKey: key,
        day: day ?? emptyDay(key),
        previousQuestion,
        habits: views,
        evidenceTotal: views.reduce((n, h) => n + h.today, 0),
        hunchesOpen,
        captures,
        affirmations,
        name,
      };
    },
    [repos],
  );

  // (Re)load when the day rolls over; write any pending edits to the old day first.
  useEffect(() => {
    let cancelled = false;
    void flush()
      .catch(() => undefined)
      .then(() => load(dayKey))
      .then((d) => {
        if (!cancelled) setData(d);
      });
    return () => {
      cancelled = true;
    };
  }, [dayKey, flush, load]);

  // Never lose an edit when the app goes to the background or the screen unmounts.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') void flush().catch(() => undefined);
    });
    return () => {
      sub.remove();
      void flush().catch(() => undefined);
    };
  }, [flush]);

  const refresh = useCallback(async () => {
    // Write pending text first so reloading never reverts what was just typed.
    await flush();
    const d = await load(dayKey);
    setData(d);
  }, [dayKey, flush, load]);

  const actions = useMemo<TodayActions>(
    () => ({
      patchDay(patch, opts) {
        setData((d) => (d ? { ...d, day: { ...d.day, ...patch } } : d));
        const prev = pending.current?.key === dayKey ? pending.current.patch : {};
        pending.current = { key: dayKey, patch: { ...prev, ...patch } };
        if (timer.current) clearTimeout(timer.current);
        if (opts?.immediate) void flush().catch(() => undefined);
        else timer.current = setTimeout(() => void flush().catch(() => undefined), DEBOUNCE_MS);
      },
      flush,
      reload: refresh,
      setName(name) {
        setData((d) => (d ? { ...d, name } : d));
        pendingName.current = name;
        if (nameTimer.current) clearTimeout(nameTimer.current);
        nameTimer.current = setTimeout(() => void flush().catch(() => undefined), DEBOUNCE_MS);
      },
      async addHabit(cue, action) {
        await track(repos.habits.create({ cue, action, createdDate: dayKey }));
        await refresh();
      },
      async deleteHabit(id) {
        await track(repos.habits.softDelete(id));
        await refresh();
      },
      async addEvidence(habitId, delta) {
        await track(repos.evidence.add(habitId, dayKey, delta));
        await refresh();
      },
      async addHunch(text, confidence) {
        await track(repos.hunches.add({ text, confidence, createdDate: dayKey }));
        await refresh();
      },
      async resolveHunch(id, result) {
        await track(repos.hunches.resolve(id, result, dayKey));
        await refresh();
      },
      async addCapture(text) {
        await track(repos.captures.add(dayKey, text));
        await refresh();
      },
      async addAffirmation(text) {
        await track(repos.affirmations.add(text));
        await refresh();
      },
      async deleteAffirmation(id) {
        await track(repos.affirmations.softDelete(id));
        await refresh();
      },
    }),
    [dayKey, flush, refresh, repos, track],
  );

  const value = useMemo(() => ({ data: data?.dayKey === dayKey ? data : null, actions }), [data, dayKey, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTodayStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTodayStore must be used inside TodayStoreProvider');
  return v;
}
