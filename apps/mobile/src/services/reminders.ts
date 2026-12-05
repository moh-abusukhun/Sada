import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { ar } from '../copy/ar';
import type { Repositories } from '../repositories';
import { cancelBackupReminder, scheduleBackupReminder } from './backupReminder';

export type ReminderKind = 'morning' | 'evening';
export interface ReminderSetting {
  on: boolean;
  time: string;
}

/** Stable ids, so scheduling is idempotent (ARCHITECTURE §5). */
export const REMINDER_IDS: Record<ReminderKind, string> = {
  morning: 'reminder-morning',
  evening: 'reminder-evening',
};

export const REMINDER_CHANNEL = 'reminders';

/** "07:30" → { hour: 7, minute: 30 } */
export function parseTime(time: string): { hour: number; minute: number } {
  const [h, m] = time.split(':').map(Number);
  return { hour: h, minute: m };
}

/** { hour: 7, minute: 5 } → "07:05" */
export function formatTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/**
 * F-18: one daily local notification per session. Tapping it opens Today on that
 * segment. Turning it off cancels it; changing the time replaces it.
 */
export async function applyReminder(kind: ReminderKind, setting: ReminderSetting): Promise<void> {
  const id = REMINDER_IDS[kind];
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
  if (!setting.on) return;
  const { hour, minute } = parseTime(setting.time);
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: ar.brand, body: ar.phases[kind].hello, data: { url: `/?phase=${kind}` } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL } : null),
    },
  });
}

/** Re-applies every saved reminder (at launch, after an import). Never throws. */
export async function syncReminders(repos: Repositories): Promise<void> {
  try {
    const [morning, evening, backup] = await Promise.all([
      repos.settings.get('morning_reminder'),
      repos.settings.get('evening_reminder'),
      repos.settings.get('backup_reminder'),
    ]);
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    await applyReminder('morning', morning);
    await applyReminder('evening', evening);
    await (backup ? scheduleBackupReminder() : cancelBackupReminder().catch(() => undefined));
  } catch {
    // Reminders are a convenience; a failure here must not block the app.
  }
}
