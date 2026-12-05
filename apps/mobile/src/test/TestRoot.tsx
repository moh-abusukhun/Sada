import { Stack } from 'expo-router';
import { RepositoriesValueProvider } from '../db/RepositoriesProvider';
import type { Db } from '../db/types';
import { phaseFor } from '../domain/time';
import { AppLockProvider } from '../features/lock/AppLock';
import type { Repositories } from '../repositories';
import { SaveStatusProvider } from '../ui/SaveStatus';
import { ThemeProvider } from '../ui/ThemeContext';

/**
 * Stand-in for app/_layout.tsx in tests: the real one also loads fonts and
 * opens expo-sqlite, which need a device. Repositories run over in-memory SQLite.
 */
export function makeTestRoot(repos: Repositories, db: Db) {
  return function TestRoot() {
    return (
      <ThemeProvider initialPhase={phaseFor(new Date())}>
        <RepositoriesValueProvider repos={repos} db={db}>
          <SaveStatusProvider>
            <AppLockProvider>
              <Stack screenOptions={{ headerShown: false }} />
            </AppLockProvider>
          </SaveStatusProvider>
        </RepositoriesValueProvider>
      </ThemeProvider>
    );
  };
}
