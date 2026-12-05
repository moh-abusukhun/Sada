import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

/** One-off alerts for timers that must reach you with the screen locked (F-06, F-07). */
export const TIMER_ALERT_IDS = { nap: 'nap-end', incubation: 'incubation-end' } as const;
export type TimerAlert = keyof typeof TIMER_ALERT_IDS;
export const TIMER_CHANNEL = 'timers';

/**
 * Alerts whose card is on screen right now. The card beeps itself, so the
 * notification is shown without its sound (no double ring).
 */
const onScreen = new Set<string>();
export function setTimerOnScreen(kind: TimerAlert, visible: boolean): void {
  if (visible) onScreen.add(TIMER_ALERT_IDS[kind]);
  else onScreen.delete(TIMER_ALERT_IDS[kind]);
}
export function isTimerOnScreen(id: string): boolean {
  return onScreen.has(id);
}

/**
 * Schedules (or replaces) the alert for `endsAt`. Default sound only: Expo Go
 * has no custom sounds, and Silent mode or Focus can mute it (accepted 5 Dec 2026).
 * Returns false if notifications are not allowed.
 */
export async function scheduleTimerAlert(
  kind: TimerAlert,
  endsAt: number,
  content: { title: string; body: string; url: string },
): Promise<boolean> {
  const id = TIMER_ALERT_IDS[kind];
  try {
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => undefined);
    const perm = await Notifications.getPermissionsAsync();
    const granted = perm.granted || (perm.canAskAgain && (await Notifications.requestPermissionsAsync()).granted);
    if (!granted) return false;
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: content.title, body: content.body, data: { url: content.url }, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: endsAt,
        ...(Platform.OS === 'android' ? { channelId: TIMER_CHANNEL } : null),
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelTimerAlert(kind: TimerAlert): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(TIMER_ALERT_IDS[kind]).catch(() => undefined);
}
