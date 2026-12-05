import { z } from 'zod';
import { DEFAULT_ROLLOVER_HOUR } from '../domain/time';
import type { Db, RepoDeps } from '../db/types';

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'HH:MM');
const reminder = z.object({ on: z.boolean(), time });

/**
 * Every setting, its schema and its default. Values are stored as JSON and
 * validated on read: a corrupt or outdated value falls back to the default
 * instead of crashing a screen. Adding a key needs no migration.
 */
export const SETTINGS = {
  name: { schema: z.string().max(60), default: '' },
  rollover_hour: { schema: z.number().int().min(0).max(23), default: DEFAULT_ROLLOVER_HOUR },
  // ⚠️ Guess: default times until onboarding asks (DESIGN.md §2).
  morning_reminder: { schema: reminder, default: { on: false, time: '07:00' } },
  evening_reminder: { schema: reminder, default: { on: false, time: '21:30' } },
  sound: {
    schema: z.object({
      type: z.enum(['off', 'beat', 'noise']),
      beat: z.union([z.literal(6), z.literal(10)]),
      carrier: z.union([z.literal(200), z.literal(432), z.literal(528)]),
      volume: z.number().int().min(0).max(100),
      sleepOffMin: z.number().int().min(1).max(60),
    }),
    // Prototype defaults: off, theta 6 Hz, 200 Hz carrier, 50 %; sleep-off 20 min (brief).
    default: { type: 'off', beat: 6, carrier: 200, volume: 50, sleepOffMin: 20 },
  },
  hidden_visual: { schema: z.boolean(), default: false },
  hidden_audio: { schema: z.boolean(), default: false },
  voice_id: { schema: z.string().nullable(), default: null },
  voice_provider: { schema: z.enum(['elevenlabs', 'cartesia']).nullable(), default: null },
  app_lock: { schema: z.boolean(), default: false },
  coach_context_default: { schema: z.boolean(), default: false },
  // Phase 4: the Sada proxy's address (not a secret; the device token lives in SecureStore).
  coach_url: { schema: z.string().url().max(300).nullable(), default: null },
  // F-23 export (Phase 1): when the last backup was made, and the weekly reminder.
  last_export_at: { schema: z.number().int().nullable(), default: null },
  backup_reminder: { schema: z.boolean(), default: false },
} as const;

export type SettingKey = keyof typeof SETTINGS;
export type SettingValue<K extends SettingKey> = z.infer<(typeof SETTINGS)[K]['schema']>;

export function createSettingsRepo(db: Db, deps: Pick<RepoDeps, 'now'>) {
  return {
    async get<K extends SettingKey>(key: K): Promise<SettingValue<K>> {
      const spec = SETTINGS[key];
      const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM settings WHERE key = ?', [key]);
      if (!row) return spec.default as SettingValue<K>;
      try {
        const parsed = spec.schema.safeParse(JSON.parse(row.value));
        return (parsed.success ? parsed.data : spec.default) as SettingValue<K>;
      } catch {
        return spec.default as SettingValue<K>;
      }
    },

    async set<K extends SettingKey>(key: K, value: SettingValue<K>): Promise<void> {
      const parsed = SETTINGS[key].schema.parse(value);
      await db.runAsync(
        `INSERT INTO settings (key, value, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
        [key, JSON.stringify(parsed), deps.now()],
      );
    },
  };
}

export type SettingsRepo = ReturnType<typeof createSettingsRepo>;
