import type { NotebookSnapshot } from '../domain/coachContext';
import type { Repositories } from '../repositories';

/** Everything `buildContext` reads, straight from SQLite. */
export async function loadSnapshot(repos: Repositories): Promise<NotebookSnapshot> {
  const [days, evidence, captures, habits, affirmations] = await Promise.all([
    repos.days.listAll(),
    repos.evidence.totalsAll(),
    repos.captures.listAll(),
    repos.habits.listActive(),
    repos.affirmations.list(),
  ]);
  const caps: Record<string, string[]> = {};
  for (const c of captures) (caps[c.date] ??= []).push(c.text);
  return { days, evidence, captures: caps, habits, affirmations: affirmations.map((a) => a.text) };
}
