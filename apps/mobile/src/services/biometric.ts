import * as LocalAuthentication from 'expo-local-authentication';
import { ar } from '../copy/ar';

/** True if the device has Face ID, Touch ID or at least a passcode set up. */
export async function canLock(): Promise<boolean> {
  try {
    return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

/**
 * Face ID, falling back to the device passcode. ⚠️ Guess: in Expo Go, iOS may
 * go straight to the passcode if Expo Go lacks a Face ID usage description.
 */
export async function authenticate(): Promise<boolean> {
  try {
    const r = await LocalAuthentication.authenticateAsync({
      promptMessage: ar.lock.prompt,
      cancelLabel: ar.common.cancel,
    });
    return r.success;
  } catch {
    return false;
  }
}
