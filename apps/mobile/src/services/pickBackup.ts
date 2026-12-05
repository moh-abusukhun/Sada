import { File } from 'expo-file-system';
import { ImportError, MAX_IMPORT_BYTES } from './importData';

/** Opens the Files picker for a JSON backup. Returns its text, or null if cancelled. */
export async function pickBackupText(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
  if (picked.canceled) return null;
  const file = picked.result;
  if ((file.size ?? 0) > MAX_IMPORT_BYTES) throw new ImportError('too_big');
  return file.text();
}
