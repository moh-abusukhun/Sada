import type { Db, RepoDeps } from '../db/types';
import { createAffirmationRepo } from './affirmationRepo';
import { createAudioCacheRepo } from './audioCacheRepo';
import { createCaptureRepo } from './captureRepo';
import { createCounterRepo } from './counterRepo';
import { createDayRepo } from './dayRepo';
import { createEvidenceRepo } from './evidenceRepo';
import { createHabitRepo } from './habitRepo';
import { createHunchRepo } from './hunchRepo';
import { createInsightRepo } from './insightRepo';
import { createSettingsRepo } from './settingsRepo';

export function createRepositories(db: Db, deps: RepoDeps) {
  return {
    days: createDayRepo(db, deps),
    habits: createHabitRepo(db, deps),
    evidence: createEvidenceRepo(db, deps),
    captures: createCaptureRepo(db, deps),
    hunches: createHunchRepo(db, deps),
    affirmations: createAffirmationRepo(db, deps),
    insights: createInsightRepo(db, deps),
    counters: createCounterRepo(db),
    settings: createSettingsRepo(db, deps),
    audioCache: createAudioCacheRepo(db, deps),
  };
}

export type Repositories = ReturnType<typeof createRepositories>;
