import { LATEST_VERSION } from '../db/migrations';
import type { Db } from '../db/types';

/**
 * F-23 export: every table the user owns, rows as stored (including deleted
 * rows' tombstones, so a later import can merge by id and `updated_at`).
 * Cached voice audio is left out: it can be regenerated.
 */
export const EXPORT_TABLES = [
  'day',
  'habit',
  'evidence',
  'capture',
  'hunch',
  'affirmation',
  'settings',
  'insight',
  'counter',
] as const;

export type ExportTable = (typeof EXPORT_TABLES)[number];

export interface SadaExport {
  format: 'sada-export';
  version: 1;
  schema_version: number;
  exported_at: string;
  tables: Record<ExportTable, Record<string, unknown>[]>;
}

export async function buildExport(db: Db, now: Date): Promise<SadaExport> {
  const tables = {} as SadaExport['tables'];
  for (const t of EXPORT_TABLES) {
    // Table names come from the constant list above, never from input.
    tables[t] = await db.getAllAsync<Record<string, unknown>>(`SELECT * FROM ${t} ORDER BY rowid`, []);
  }
  return { format: 'sada-export', version: 1, schema_version: LATEST_VERSION, exported_at: now.toISOString(), tables };
}

/** e.g. sada-2026-12-05.json */
export function exportFileName(dayKey: string): string {
  return `sada-${dayKey}.json`;
}
