import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { RepositoriesValueProvider } from '../db/RepositoriesProvider';
import type { Db } from '../db/types';
import type { DayKey } from '../domain/time';
import { HiddenMessagesProvider } from '../features/hidden/HiddenMessages';
import { SoundProvider } from '../features/sound/SoundStore';
import { VoiceStoreProvider } from '../features/voice/VoiceStore';
import { PlayersProvider } from '../features/today/players';
import { TodayStoreProvider } from '../features/today/TodayStore';
import { createRepositories, type Repositories } from '../repositories';
import { SaveStatusProvider } from '../ui/SaveStatus';
import { ThemeProvider } from '../ui/ThemeContext';
import { openTestDb, testDeps } from './testDb';
import type { CoachClient } from '../providers/coach';
import type { VoiceClient } from '../providers/voice';
import { CoachValueProvider } from '../providers/CoachProvider';
import { coachValue } from './TestRoot';

/** A fresh in-memory database with real repositories. */
export async function makeRepos() {
  const db = await openTestDb();
  const repos = createRepositories(db, testDeps(Date.now()));
  return { db, repos };
}

/** Renders a card with the same providers the Today tab uses, over real SQL. */
export async function renderWithStore(
  ui: ReactElement,
  opts: { dayKey?: DayKey; repos?: Repositories; db?: Db; coach?: CoachClient | null; voice?: VoiceClient | null } = {},
) {
  const { repos, db } = opts.repos && opts.db ? { repos: opts.repos, db: opts.db } : await makeRepos();
  const dayKey = opts.dayKey ?? '2026-12-05';
  const result = await render(
    <ThemeProvider initialPhase="morning">
      <RepositoriesValueProvider repos={repos} db={db}>
        <SaveStatusProvider>
          <CoachValueProvider value={coachValue(opts.coach ?? null, opts.voice ?? null)}>
            <VoiceStoreProvider>
              <SoundProvider>
                <HiddenMessagesProvider>
                  <TodayStoreProvider dayKey={dayKey}>
                    <PlayersProvider>{ui}</PlayersProvider>
                  </TodayStoreProvider>
                </HiddenMessagesProvider>
              </SoundProvider>
            </VoiceStoreProvider>
          </CoachValueProvider>
        </SaveStatusProvider>
      </RepositoriesValueProvider>
    </ThemeProvider>,
  );
  return { ...result, repos, dayKey };
}
