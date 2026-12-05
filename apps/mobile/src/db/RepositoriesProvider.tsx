import * as Crypto from 'expo-crypto';
import { useSQLiteContext } from 'expo-sqlite';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { createRepositories, type Repositories } from '../repositories';
import type { Db } from './types';

const RepoContext = createContext<{ repos: Repositories; db: Db } | null>(null);

const appDeps = { now: () => Date.now(), newId: () => Crypto.randomUUID() };

/** Builds the repositories once over the database opened by `SQLiteProvider`. */
export function RepositoriesProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const value = useMemo(() => ({ repos: createRepositories(db, appDeps), db }), [db]);
  return <RepoContext.Provider value={value}>{children}</RepoContext.Provider>;
}

/** Supplies ready-made repositories (tests run them over an in-memory SQLite). */
export function RepositoriesValueProvider({
  repos,
  db,
  children,
}: {
  repos: Repositories;
  db: Db;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ repos, db }), [repos, db]);
  return <RepoContext.Provider value={value}>{children}</RepoContext.Provider>;
}

function useRepoContext() {
  const r = useContext(RepoContext);
  if (!r) throw new Error('Must be used inside RepositoriesProvider');
  return r;
}

export function useRepositories(): Repositories {
  return useRepoContext().repos;
}

/** The open database, for services that read whole tables (export). */
export function useDb(): Db {
  return useRepoContext().db;
}
