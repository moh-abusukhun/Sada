import { Stack } from 'expo-router';
import { RepositoriesValueProvider } from '../db/RepositoriesProvider';
import type { Db } from '../db/types';
import { phaseFor } from '../domain/time';
import { HiddenMessagesProvider } from '../features/hidden/HiddenMessages';
import { AppLockProvider } from '../features/lock/AppLock';
import { SoundProvider } from '../features/sound/SoundStore';
import type { CoachClient } from '../providers/coach';
import { CoachValueProvider, type CoachValue } from '../providers/CoachProvider';
import type { Repositories } from '../repositories';
import { SaveStatusProvider } from '../ui/SaveStatus';
import { ThemeProvider } from '../ui/ThemeContext';

/**
 * Stand-in for app/_layout.tsx in tests: the real one also loads fonts and
 * opens expo-sqlite, which need a device. Repositories run over in-memory SQLite.
 */
export function makeTestRoot(repos: Repositories, db: Db, coach: CoachClient | null = null) {
  const value = coachValue(coach);
  return function TestRoot() {
    return (
      <ThemeProvider initialPhase={phaseFor(new Date())}>
        <RepositoriesValueProvider repos={repos} db={db}>
          <SaveStatusProvider>
            <AppLockProvider>
              <CoachValueProvider value={value}>
                <SoundProvider>
                  <HiddenMessagesProvider>
                    <Stack screenOptions={{ headerShown: false }} />
                  </HiddenMessagesProvider>
                </SoundProvider>
              </CoachValueProvider>
            </AppLockProvider>
          </SaveStatusProvider>
        </RepositoriesValueProvider>
      </ThemeProvider>
    );
  };
}

/** A connected coach backed by `client`, or the "not set up" state when null. */
export function coachValue(client: CoachClient | null): CoachValue {
  return {
    status: client ? 'ready' : 'unset',
    client,
    url: client ? 'https://proxy.test' : null,
    connect: jest.fn(async () => undefined),
    disconnect: jest.fn(async () => undefined),
    reload: jest.fn(async () => undefined),
  };
}
