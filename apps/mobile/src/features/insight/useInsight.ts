import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { useRepositories } from '../../db/RepositoriesProvider';
import { calibration, hasContent, weekColumns, type Calibration, type WeekColumn } from '../../domain/insight';
import { lastDayKeys, type DayKey } from '../../domain/time';
import type { Habit } from '../../repositories/habitRepo';
import type { Insight } from '../../repositories/insightRepo';

export interface InsightData {
  week: WeekColumn[];
  practiceDays: number;
  evidenceTotal: number;
  habits: (Habit & { days: number })[];
  calibration: Calibration;
  latest: Insight | null;
}

/** Everything the البصيرة screen shows, reloaded whenever the tab is focused. */
export function useInsight(today: DayKey, version = 0): InsightData | null {
  const repos = useRepositories();
  const [data, setData] = useState<InsightData | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void (async () => {
        const [days, evidence, captures, habits, hunches, latest] = await Promise.all([
          repos.days.listAll(),
          repos.evidence.totalsAll(),
          repos.captures.listAll(),
          repos.habits.listActive(),
          repos.hunches.listAll(),
          repos.insights.latest(),
        ]);
        const habitDays = await Promise.all(habits.map((h) => repos.evidence.daysPerformed(h.id)));
        if (!alive) return;
        const byDay = Object.fromEntries(days.map((d) => [d.date, d]));
        const capCount: Record<DayKey, number> = {};
        for (const c of captures) capCount[c.date] = (capCount[c.date] ?? 0) + 1;
        const keys = new Set<DayKey>([...Object.keys(byDay), ...Object.keys(evidence), ...Object.keys(capCount)]);
        setData({
          week: weekColumns(lastDayKeys(today, 7), today, byDay, evidence),
          practiceDays: [...keys].filter((k) => hasContent(byDay[k], evidence[k] ?? 0, capCount[k] ?? 0)).length,
          evidenceTotal: Object.values(evidence).reduce((a, n) => a + n, 0),
          habits: habits.map((h, i) => ({ ...h, days: habitDays[i] })),
          calibration: calibration(hunches),
          latest,
        });
      })().catch(() => undefined);
      return () => {
        alive = false;
      };
      // `version` is a reload trigger (bumped after a new pattern analysis).
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [repos, today, version]),
  );
  return data;
}
