import { z } from 'zod';
import { LATEST_VERSION } from '../db/migrations';
import type { Db, SqlValue } from '../db/types';
import { EXPORT_TABLES, type ExportTable, type SadaExport } from './exportData';

/** Primary key of each exported table (ARCHITECTURE §4). */
const KEYS: Record<ExportTable, string[]> = {
  day: ['date'],
  habit: ['id'],
  evidence: ['habit_id', 'date'],
  capture: ['id'],
  hunch: ['id'],
  affirmation: ['id'],
  settings: ['key'],
  insight: ['id'],
  counter: ['name', 'date'],
};

/** A backup bigger than this is not a Sada backup. */
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

export type ImportErrorCode = 'not_json' | 'wrong_format' | 'newer_schema' | 'bad_rows' | 'too_big';
export class ImportError extends Error {
  constructor(readonly code: ImportErrorCode) {
    super(code);
  }
}

const cell = z.union([z.string(), z.number(), z.null()]);
const row = z.record(z.string(), cell);
const exportSchema = z.object({
  format: z.literal('sada-export'),
  version: z.literal(1),
  schema_version: z.number().int().min(1),
  exported_at: z.string(),
  tables: z.object(
    Object.fromEntries(EXPORT_TABLES.map((t) => [t, z.array(row).default([])])) as Record<
      ExportTable,
      z.ZodDefault<z.ZodArray<typeof row>>
    >,
  ),
});

/** Parses and validates a backup file's text. Throws ImportError. */
export function parseExport(text: string): SadaExport {
  if (text.length > MAX_IMPORT_BYTES) throw new ImportError('too_big');
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ImportError('not_json');
  }
  const parsed = exportSchema.safeParse(json);
  if (!parsed.success) throw new ImportError('wrong_format');
  if (parsed.data.schema_version > LATEST_VERSION) throw new ImportError('newer_schema');
  return parsed.data as SadaExport;
}

export interface ImportSummary {
  added: number;
  updated: number;
  /** Rows the device already had in the same or a newer version. */
  kept: number;
}

/**
 * F-23 import: merges a backup into this device, row by row. A row is added if
 * it is new, replaces the local one only if its `updated_at` is newer, and is
 * otherwise left alone, so importing the same file twice changes nothing.
 * Counters keep the larger value. All or nothing: one transaction.
 */
export async function importData(db: Db, data: SadaExport): Promise<ImportSummary> {
  const sum: ImportSummary = { added: 0, updated: 0, kept: 0 };
  try {
    await db.withTransactionAsync(async () => {
      for (const table of EXPORT_TABLES) {
        const info = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${table})`, []);
        const columns = new Set(info.map((c) => c.name));
        const keys = KEYS[table];
        for (const incoming of data.tables[table] ?? []) {
          // Cells were validated as string, number or null by parseExport.
          const r = { ...incoming } as Record<string, SqlValue>;
          // Column names are checked against the real table before they reach SQL.
          const cols = Object.keys(r);
          if (cols.some((c) => !columns.has(c)) || keys.some((k) => r[k] == null)) throw new ImportError('bad_rows');
          // Recorded audio paths belong to the device that made them.
          if (table === 'affirmation') r.audio_path = null;
          const where = keys.map((k) => `${k} = ?`).join(' AND ');
          const keyVals = keys.map((k) => r[k]);
          const local = await db.getFirstAsync<Record<string, SqlValue>>(
            `SELECT * FROM ${table} WHERE ${where}`,
            keyVals,
          );
          if (!local) {
            const names = Object.keys(r);
            await db.runAsync(
              `INSERT INTO ${table} (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
              names.map((n) => r[n]),
            );
            sum.added++;
          } else if (table === 'counter') {
            const v = Number(r.value ?? 0);
            if (v > Number(local.value)) {
              await db.runAsync(`UPDATE counter SET value = ? WHERE ${where}`, [v, ...keyVals]);
              sum.updated++;
            } else sum.kept++;
          } else if (Number(r.updated_at ?? 0) > Number(local.updated_at ?? 0)) {
            const names = Object.keys(r).filter((n) => !keys.includes(n));
            await db.runAsync(`UPDATE ${table} SET ${names.map((n) => `${n} = ?`).join(', ')} WHERE ${where}`, [
              ...names.map((n) => r[n]),
              ...keyVals,
            ]);
            sum.updated++;
          } else sum.kept++;
        }
      }
    });
  } catch (e) {
    if (e instanceof ImportError) throw e;
    // A constraint failed (a missing required field, evidence for an unknown habit…).
    throw new ImportError('bad_rows');
  }
  return sum;
}
