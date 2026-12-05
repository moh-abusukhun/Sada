import type { DayKey } from '../domain/time';
import { isDayKey } from '../domain/time';
import type { Db, RepoDeps } from '../db/types';

import type { IncubStage } from '../domain/incubation';

export type { IncubStage };

/** One row of `day`, in the app's camelCase. */
export interface Day {
  date: DayKey;
  wake: string | null;
  wish: string | null;
  outcome: string | null;
  obstacle: string | null;
  cue: string | null;
  action: string | null;
  writing: string | null;
  dream: string | null;
  selfTalk: string | null;
  question: string | null;
  incubProblem: string | null;
  incubPrep: string | null;
  incubBack: string | null;
  incubStage: IncubStage;
  incubStageEndsAt: number | null;
  napQuestion: string | null;
  napNote: string | null;
  napEndsAt: number | null;
  vizDone: boolean;
  affDone: boolean;
  dreamDone: boolean;
  morningDoneAt: number | null;
  eveningDoneAt: number | null;
  updatedAt: number;
}

export type DayPatch = Partial<Omit<Day, 'date' | 'updatedAt'>>;

/** camelCase field → column. The only place column names for `day` are spelled. */
const COLUMNS = {
  wake: 'wake',
  wish: 'wish',
  outcome: 'outcome',
  obstacle: 'obstacle',
  cue: 'cue',
  action: 'action',
  writing: 'writing',
  dream: 'dream',
  selfTalk: 'self_talk',
  question: 'question',
  incubProblem: 'incub_problem',
  incubPrep: 'incub_prep',
  incubBack: 'incub_back',
  incubStage: 'incub_stage',
  incubStageEndsAt: 'incub_stage_ends_at',
  napQuestion: 'nap_question',
  napNote: 'nap_note',
  napEndsAt: 'nap_ends_at',
  vizDone: 'viz_done',
  affDone: 'aff_done',
  dreamDone: 'dream_done',
  morningDoneAt: 'morning_done_at',
  eveningDoneAt: 'evening_done_at',
} as const satisfies Record<keyof DayPatch, string>;

const BOOLEAN_FIELDS = new Set<keyof DayPatch>(['vizDone', 'affDone', 'dreamDone']);

type DayRow = Record<string, string | number | null>;

function fromRow(r: DayRow): Day {
  const out: Record<string, unknown> = { date: r.date, updatedAt: r.updated_at };
  for (const [field, col] of Object.entries(COLUMNS)) {
    const v = r[col];
    out[field] = BOOLEAN_FIELDS.has(field as keyof DayPatch) ? v === 1 : v;
  }
  return out as unknown as Day;
}

export function emptyDay(date: DayKey): Day {
  return {
    date,
    wake: null,
    wish: null,
    outcome: null,
    obstacle: null,
    cue: null,
    action: null,
    writing: null,
    dream: null,
    selfTalk: null,
    question: null,
    incubProblem: null,
    incubPrep: null,
    incubBack: null,
    incubStage: 'idle',
    incubStageEndsAt: null,
    napQuestion: null,
    napNote: null,
    napEndsAt: null,
    vizDone: false,
    affDone: false,
    dreamDone: false,
    morningDoneAt: null,
    eveningDoneAt: null,
    updatedAt: 0,
  };
}

export function createDayRepo(db: Db, deps: Pick<RepoDeps, 'now'>) {
  return {
    async get(date: DayKey): Promise<Day | null> {
      const r = await db.getFirstAsync<DayRow>('SELECT * FROM day WHERE date = ?', [date]);
      return r ? fromRow(r) : null;
    },

    /** Upserts only the given fields; other columns keep their values. */
    async patch(date: DayKey, patch: DayPatch): Promise<Day> {
      if (!isDayKey(date)) throw new RangeError(`Not a day key: ${date}`);
      const fields = (Object.keys(patch) as (keyof DayPatch)[]).filter((f) => f in COLUMNS);
      const cols = fields.map((f) => COLUMNS[f]);
      const values = fields.map((f) => {
        const v = patch[f];
        if (BOOLEAN_FIELDS.has(f)) return v ? 1 : 0;
        return (v ?? null) as string | number | null;
      });
      const now = deps.now();
      const insertCols = ['date', ...cols, 'updated_at'];
      const updates = [...cols.map((c) => `${c} = excluded.${c}`), 'updated_at = excluded.updated_at'];
      await db.runAsync(
        `INSERT INTO day (${insertCols.join(', ')}) VALUES (${insertCols.map(() => '?').join(', ')})
         ON CONFLICT(date) DO UPDATE SET ${updates.join(', ')}`,
        [date, ...values, now],
      );
      const saved = await this.get(date);
      if (!saved) throw new Error(`day ${date} vanished after write`);
      return saved;
    },

    /** Days in [from, to], oldest first. */
    async listRange(from: DayKey, to: DayKey): Promise<Day[]> {
      const rows = await db.getAllAsync<DayRow>('SELECT * FROM day WHERE date >= ? AND date <= ? ORDER BY date', [
        from,
        to,
      ]);
      return rows.map(fromRow);
    },

    /** F-01: the latest question left on an earlier day (prototype `prevQuestion`). */
    async previousQuestion(today: DayKey): Promise<{ date: DayKey; question: string } | null> {
      return db.getFirstAsync<{ date: string; question: string }>(
        `SELECT date, question FROM day
         WHERE date < ? AND question IS NOT NULL AND TRIM(question) != ''
         ORDER BY date DESC LIMIT 1`,
        [today],
      );
    },

    async listAll(): Promise<Day[]> {
      const rows = await db.getAllAsync<DayRow>('SELECT * FROM day ORDER BY date', []);
      return rows.map(fromRow);
    },
  };
}

export type DayRepo = ReturnType<typeof createDayRepo>;
