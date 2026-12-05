import * as Crypto from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createRepositories, type Repositories } from '../repositories';

const RepoContext = createContext<Repositories | null>(null);

const appDeps = { now: () => Date.now(), newId: () => Crypto.randomUUID() };

/** Builds the repositories once over the database opened by `SQLiteProvider`. */
export function RepositoriesProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const repos = useMemo(() => createRepositories(db, appDeps), [db]);
  return <RepoContext.Provider value={repos}>{children}</RepoContext.Provider>;
}

export function useRepositories(): Repositories {
  const r = useContext(RepoContext);
  if (!r) throw new Error('useRepositories must be used inside RepositoriesProvider');
  return r;
}
