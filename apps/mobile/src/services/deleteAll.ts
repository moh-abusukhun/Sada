import * as Notifications from 'expo-notifications';
import type { Db } from '../db/types';
import { EXPORT_TABLES } from './exportData';

/**
 * F-23 "احذف كل شيء": removes every row on this device (children before
 * parents), and cancels every scheduled reminder and timer alert.
 * Phase 6 adds the audio cache folder and the cloned voice at the provider.
 */
export async function deleteAllData(db: Db): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const t of [...EXPORT_TABLES].reverse()) await db.runAsync(`DELETE FROM ${t}`, []);
    await db.runAsync('DELETE FROM audio_cache', []);
  });
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}
