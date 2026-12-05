import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { SLEEP_OFF_OPTIONS, type Beat, type Carrier, type SoundType } from '../../domain/sound';
import { MINUTE, mmss } from '../../domain/timer';
import { useCountdown } from '../../hooks/useCountdown';
import { Button } from '../../ui/Button';
import { Chip, Row, StatusMsg } from '../../ui/bits';
import { Segmented } from '../../ui/Segmented';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';
import { fonts, minTouch } from '../../ui/theme';
import { useSound } from './SoundStore';

const c = ar.sound;
const TYPES = (['off', 'beat', 'noise'] as const).map((v) => ({ value: v, label: c.types[v] }));
const BEATS = ([6, 10] as const).map((v) => ({ value: String(v), label: c.beats[v] }));
const CARRIERS = ([200, 432, 528] as const).map((v) => ({ value: String(v), label: c.carriers[v] }));
const SLEEP = SLEEP_OFF_OPTIONS.map((v) => ({ value: String(v), label: String(v) }));

/**
 * Prototype `soundPanel` (F-19): a collapsible panel at the top of Today. Adds
 * the brief's headphone notice before binaural beats and the sleep-off timer.
 */
export function SoundPanel() {
  const { colors, accent } = useTheme();
  const s = useSound();
  const [open, setOpen] = useState(false);
  const left = useCountdown(s.endsAt, s.prefs.sleepOffMin * MINUTE);
  const chip = s.type === 'beat' ? c.chip.beat(s.prefs.beat) : c.chip[s.type];

  return (
    <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${c.title}: ${chip}`}
        accessibilityHint={c.open}
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((o) => !o)}
        style={styles.summary}
      >
        <T variant="body" style={styles.title}>
          {c.title}
        </T>
        <Chip label={chip} />
      </Pressable>
      {open ? (
        <View style={styles.inner}>
          <T variant="why" muted>
            {c.why}
          </T>
          <Segmented<SoundType>
            label={c.type}
            options={TYPES}
            value={s.awaitingHeadphones ? 'beat' : s.type}
            onChange={s.setType}
          />
          {s.awaitingHeadphones ? (
            <View style={[styles.notice, { borderColor: accent }]} accessibilityLiveRegion="polite">
              <T variant="body">{c.headphones}</T>
              <Row>
                <Button kind="primary" label={c.headphonesOk} onPress={s.confirmHeadphones} />
              </Row>
            </View>
          ) : null}
          {s.type === 'beat' ? (
            <>
              <Label text={c.beat} />
              <Segmented
                label={c.beat}
                options={BEATS}
                value={String(s.prefs.beat)}
                onChange={(v) => s.setPrefs({ beat: Number(v) as Beat })}
              />
              <Label text={c.carrier} />
              <Segmented
                label={c.carrier}
                options={CARRIERS}
                value={String(s.prefs.carrier)}
                onChange={(v) => s.setPrefs({ carrier: Number(v) as Carrier })}
              />
              <T variant="why" muted>
                {c.carrierNote}
              </T>
            </>
          ) : null}
          <Label text={c.volume} />
          {/* RTL: grows from the right, like the prototype's range input. */}
          <Slider
            accessibilityLabel={c.volume}
            minimumValue={0}
            maximumValue={100}
            step={5}
            value={s.prefs.volume}
            onValueChange={(v) => s.setPrefs({ volume: Math.round(v) })}
            minimumTrackTintColor={accent}
            maximumTrackTintColor={colors.inputLine}
            thumbTintColor={accent}
            inverted
            style={styles.slider}
          />
          <Label text={c.sleepOff} />
          <Segmented
            label={c.sleepOff}
            options={SLEEP}
            value={String(s.prefs.sleepOffMin)}
            onChange={(v) => s.setPrefs({ sleepOffMin: Number(v) })}
          />
          {s.endsAt != null ? (
            <T variant="why" muted accessibilityLiveRegion="polite">
              {c.endsIn(mmss(left))}
            </T>
          ) : null}
          <StatusMsg text={s.message} />
        </View>
      ) : null}
    </View>
  );
}

function Label({ text }: { text: string }) {
  return (
    <T variant="why" style={{ fontFamily: fonts.bodyMedium }} importantForAccessibility="no" accessibilityElementsHidden>
      {text}
    </T>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 16 },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    minHeight: minTouch,
  },
  title: { fontFamily: fonts.bodySemiBold },
  inner: { gap: 12, paddingBottom: 16 },
  notice: { borderStartWidth: 3, paddingStart: 10, gap: 8 },
  slider: { width: '100%', height: minTouch },
});
