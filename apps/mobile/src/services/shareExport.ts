import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Db } from '../db/types';
import { buildExport, exportFileName } from './exportData';

/**
 * Writes the export to the app's cache folder and opens the share sheet, so the
 * owner can save it to Files, iCloud Drive or send it to themselves.
 */
export async function shareExport(db: Db, dayKey: string, dialogTitle: string): Promise<void> {
  const data = await buildExport(db, new Date());
  const file = new File(Paths.cache, exportFileName(dayKey));
  if (file.exists) file.delete();
  file.create();
  file.write(JSON.stringify(data, null, 2));
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle });
}
