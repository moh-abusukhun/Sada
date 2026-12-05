import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/** Bundled loops (scripts/gen-audio.mjs). Keys match `loopName` in domain/sound. */
const LOOPS: Record<string, number> = {
  'beat-6-200': require('../../assets/audio/beat-6-200.wav'),
  'beat-6-432': require('../../assets/audio/beat-6-432.wav'),
  'beat-6-528': require('../../assets/audio/beat-6-528.wav'),
  'beat-10-200': require('../../assets/audio/beat-10-200.wav'),
  'beat-10-432': require('../../assets/audio/beat-10-432.wav'),
  'beat-10-528': require('../../assets/audio/beat-10-528.wav'),
  noise: require('../../assets/audio/noise.wav'),
};

export interface LoopHandle {
  setVolume(v: number): void;
  stop(): void;
}

/**
 * Starts a looping session sound at `volume` (0–1, already capped by the
 * caller). Plays in silent mode, mixes with other apps, and never in the
 * background: Sada stops the sound when the app leaves the screen.
 * Returns null if the sound could not start.
 */
export function startLoop(name: string, volume: number): LoopHandle | null {
  const source = LOOPS[name];
  if (source == null) return null;
  let player: AudioPlayer | null = null;
  try {
    void setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false }).catch(() => undefined);
    player = createAudioPlayer(source);
    player.loop = true;
    player.volume = volume;
    player.play();
  } catch {
    try {
      player?.remove();
    } catch {
      // already gone
    }
    return null;
  }
  const p = player;
  let stopped = false;
  return {
    setVolume(v) {
      if (stopped) return;
      try {
        p.volume = v;
      } catch {
        // ignore: the next start applies the volume again
      }
    },
    stop() {
      if (stopped) return;
      stopped = true;
      try {
        p.pause();
        p.remove();
      } catch {
        // ignore
      }
    },
  };
}
