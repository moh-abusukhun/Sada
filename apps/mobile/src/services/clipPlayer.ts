import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';

export interface ClipHandle {
  /** Resolves when the clip ends or is stopped. */
  done: Promise<void>;
  stop(): void;
}

/** Plays one voice clip once at `volume` (0–1). Rejects `done` if it cannot play. */
export function playClip(uri: string, volume = 1): ClipHandle {
  let finish: () => void = () => undefined;
  let fail: (e: unknown) => void = () => undefined;
  const done = new Promise<void>((res, rej) => {
    finish = res;
    fail = rej;
  });
  let stopped = false;
  let player: ReturnType<typeof createAudioPlayer> | null = null;
  const release = () => {
    try {
      player?.remove();
    } catch {
      // already released
    }
    player = null;
  };
  try {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => undefined);
    player = createAudioPlayer({ uri });
    player.volume = volume;
    player.addListener('playbackStatusUpdate', (s) => {
      if (s.didJustFinish && !stopped) {
        stopped = true;
        release();
        finish();
      }
    });
    player.play();
  } catch (e) {
    release();
    fail(e);
  }
  return {
    done,
    stop() {
      if (stopped) return;
      stopped = true;
      try {
        player?.pause();
      } catch {
        // ignore
      }
      release();
      finish();
    },
  };
}
