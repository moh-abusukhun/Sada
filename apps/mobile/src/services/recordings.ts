import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
  useAudioRecorderState,
} from 'expo-audio';
import { File } from 'expo-file-system';
import { useCallback } from 'react';

/** One recording waiting to be sent for cloning (F-20). */
export interface Recording {
  uri: string;
  name: string;
  size: number;
}

/** Opens the Files picker for audio recordings (several at once). */
export async function pickRecordings(): Promise<Recording[]> {
  const picked = await File.pickFileAsync({ multipleFiles: true, mimeTypes: ['audio/*', 'video/mp4'] });
  if (picked.canceled) return [];
  return picked.result.map((f) => ({ uri: f.uri, name: f.name, size: f.size ?? 0 }));
}

export function recordingSize(uri: string): number {
  try {
    return new File(uri).size ?? 0;
  } catch {
    return 0;
  }
}

/** The upload body for a recording (expo-file-system's File is a Blob). */
export function recordingBlob(r: Recording): Blob {
  return new File(r.uri) as unknown as Blob;
}

/** Recordings are never kept on the phone after cloning (ARCHITECTURE §4). */
export function discardRecording(uri: string): void {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // Already gone.
  }
}

/** Microphone recording with expo-audio (works in Expo Go). */
export function useVoiceRecorder() {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const state = useAudioRecorderState(recorder, 250);

  const start = useCallback(async (): Promise<boolean> => {
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) return false;
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    return true;
  }, [recorder]);

  const stop = useCallback(async (): Promise<string | null> => {
    await recorder.stop();
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);
    return recorder.uri;
  }, [recorder]);

  return { recording: state.isRecording, durationMs: state.durationMillis, start, stop };
}
