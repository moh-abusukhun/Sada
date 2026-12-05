import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { Vibration } from 'react-native';

let player: AudioPlayer | null = null;

/**
 * The prototype's end-of-timer beep (three 528 Hz tones) plus a vibration, so
 * a finished timer is noticed even in silent mode. Never throws.
 */
export function beep(): void {
  try {
    if (!player) {
      void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
      player = createAudioPlayer(require('../../assets/audio/beep.wav'));
    }
    void player.seekTo(0).catch(() => undefined);
    player.play();
  } catch {
    // Sound is a nicety; the on-screen message still appears.
  }
  Vibration.vibrate([0, 300, 150, 300]);
}
