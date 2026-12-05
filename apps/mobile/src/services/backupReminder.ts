import * as Notifications from 'expo-notifications';
import { ar } from '../copy/ar';

export const BACKUP_REMINDER_ID = 'backup-weekly';

/** ⚠️ Guess: Friday 10:00 (weekday 6 in expo-notifications, where 1 = Sunday). */
export const BACKUP_WEEKDAY = 6;
export const BACKUP_HOUR = 10;

/** Asks for permission if needed. Returns false when the user has not allowed notifications. */
export async function ensureNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/** Schedules (or re-schedules) the weekly backup reminder under a stable id. */
export async function scheduleBackupReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(BACKUP_REMINDER_ID).catch(() => undefined);
  await Notifications.scheduleNotificationAsync({
    identifier: BACKUP_REMINDER_ID,
    content: { title: ar.data.reminderTitle, body: ar.data.reminderBody, data: { url: '/settings' } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: BACKUP_WEEKDAY,
      hour: BACKUP_HOUR,
      minute: 0,
    },
  });
}

export async function cancelBackupReminder(): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(BACKUP_REMINDER_ID);
}
