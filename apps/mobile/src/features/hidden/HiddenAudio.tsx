import { useEffect, useRef } from 'react';
import { HIDDEN_AUDIO_GAP_MS, hiddenAudioGain, pickMessage } from '../../domain/hidden';
import { soundGain } from '../../domain/sound';
import { playClip, type ClipHandle } from '../../services/clipPlayer';
import { useSound } from '../sound/SoundStore';
import { useVoice } from '../voice/VoiceStore';
import { useHidden } from './HiddenMessages';

/**
 * F-22: while the session's brown noise plays and the switch is on, your
 * affirmations repeat in your voice far below the noise (−30 dB). Never on
 * its own: it stops with the noise, so the sleep-off timer covers it too.
 */
export function HiddenAudio({ items }: { items: readonly string[] }) {
  const { audioOn, recordHeard } = useHidden();
  const sound = useSound();
  const voice = useVoice();
  const active = audioOn && sound.type === 'noise' && voice.state === 'ready' && items.length > 0;

  const gain = hiddenAudioGain(soundGain('noise', sound.prefs.volume));
  const latest = useRef({ items, gain, clip: voice.clip, recordHeard });
  useEffect(() => {
    latest.current = { items, gain, clip: voice.clip, recordHeard };
  });

  useEffect(() => {
    if (!active) return;
    let stopped = false;
    let current: ClipHandle | null = null;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const pause = () =>
      new Promise<void>((r) => {
        wait = setTimeout(r, HIDDEN_AUDIO_GAP_MS);
      });
    void (async () => {
      while (!stopped) {
        const text = pickMessage(latest.current.items);
        if (text == null) return;
        try {
          const uri = await latest.current.clip(text);
          if (stopped) return;
          current = playClip(uri, latest.current.gain);
          await current.done;
          current = null;
          if (stopped) return;
          latest.current.recordHeard();
        } catch {
          // No clip (offline and not cached yet): stay silent rather than retry in a loop.
          return;
        }
        await pause();
      }
    })();
    return () => {
      stopped = true;
      current?.stop();
      if (wait) clearTimeout(wait);
    };
  }, [active]);

  return null;
}
