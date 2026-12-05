import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useRepositories } from '../../db/RepositoriesProvider';
import { hasContent } from '../../domain/insight';
import type { DayKey } from '../../domain/time';
import type { Day } from '../../repositories/dayRepo';

export interface JournalEntry {
  date: DayKey;
  day: Day | null;
  evidence: number;
  captures: string[];
}

/** Every day with content, newest first; reloaded whenever the tab is focused. */
export function useJournal(): JournalEntry[] | null {
  const repos = useRepositories();
  const [entries, setEntries] = useState<JournalEntry[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void Promise.all([repos.days.listAll(), repos.evidence.totalsAll(), repos.captures.listAll()]).then(
        ([days, evidence, captures]) => {
          if (!alive) return;
          const byDay = new Map<DayKey, Day>(days.map((d) => [d.date, d]));
          const caps = new Map<DayKey, string[]>();
          for (const c of captures) caps.set(c.date, [...(caps.get(c.date) ?? []), c.text]);
          const keys = new Set<DayKey>([...byDay.keys(), ...Object.keys(evidence), ...caps.keys()]);
          const out = [...keys]
            .map((date) => ({
              date,
              day: byDay.get(date) ?? null,
              evidence: evidence[date] ?? 0,
              captures: caps.get(date) ?? [],
            }))
            .filter((e) => hasContent(e.day, e.evidence, e.captures.length))
            .sort((a, b) => (a.date < b.date ? 1 : -1));
          setEntries(out);
        },
      );
      return () => {
        alive = false;
      };
    }, [repos]),
  );
  return entries;
}
