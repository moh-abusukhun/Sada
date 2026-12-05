import { MINUTE } from './timer';

/**
 * F-06 "اشحن ثم اترك": idle → prep (10 min) → break (10 min) → back → idle.
 * State lives in the `day` row (incub_*), so it survives a restart.
 */
export type IncubStage = 'idle' | 'prep' | 'break' | 'back' | 'done';

export interface IncubState {
  stage: IncubStage;
  problem: string | null;
  prep: string | null;
  back: string | null;
  endsAt: number | null;
}

export type IncubEvent =
  | { type: 'start' }
  | { type: 'leave' } // "انتهيت، اتركها الآن"
  | { type: 'return' } // "عدت"
  | { type: 'reset' }; // "مشكلة جديدة"

export const PREP_MS = 10 * MINUTE;
export const BREAK_MS = 10 * MINUTE;

export class IncubationError extends Error {
  constructor(public readonly code: 'no_problem' | 'bad_transition') {
    super(code);
  }
}

export function incubationNext(state: IncubState, event: IncubEvent, now: number): IncubState {
  const stage = state.stage === 'done' ? 'idle' : state.stage;
  switch (event.type) {
    case 'start':
      if (stage !== 'idle') throw new IncubationError('bad_transition');
      if (!state.problem?.trim()) throw new IncubationError('no_problem');
      return { ...state, stage: 'prep', endsAt: now + PREP_MS };
    case 'leave':
      if (stage !== 'prep') throw new IncubationError('bad_transition');
      return { ...state, stage: 'break', endsAt: now + BREAK_MS };
    case 'return':
      if (stage !== 'break') throw new IncubationError('bad_transition');
      return { ...state, stage: 'back', endsAt: null };
    case 'reset':
      return { stage: 'idle', problem: null, prep: null, back: null, endsAt: null };
  }
}
