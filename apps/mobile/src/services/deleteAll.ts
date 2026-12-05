import * as Notifications from 'expo-notifications';
import type { Db } from '../db/types';
import { clearClips } from './clipFiles';
import { EXPORT_TABLES } from './exportData';

/**
 * F-23 "احذف كل شيء": removes every row on this device (children before
 * parents), deletes the saved voice clips, and cancels every scheduled
 * reminder and timer alert. Deleting the cloned voice at the provider is
 * offered separately (Settings → بياناتك), since it needs the network.
 */
export async function deleteAllData(db: Db): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const t of [...EXPORT_TABLES].reverse()) await db.runAsync(`DELETE FROM ${t}`, []);
    await db.runAsync('DELETE FROM audio_cache', []);
  });
  clearClips();
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => undefined);
}
