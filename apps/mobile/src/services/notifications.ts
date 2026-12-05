import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import { ar } from '../copy/ar';
import { REMINDER_CHANNEL } from './reminders';
import { isTimerOnScreen, TIMER_CHANNEL } from './timerAlerts';

/** Show Sada's local notifications even while the app is open. */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async (n) => {
      // The card on screen already beeped: show the banner silently.
      const quiet = isTimerOnScreen(n.request.identifier);
      return { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: !quiet, shouldSetBadge: false };
    },
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync(REMINDER_CHANNEL, {
      name: ar.notify.channelReminders,
      importance: AndroidImportance.DEFAULT,
    }).catch(() => undefined);
    void Notifications.setNotificationChannelAsync(TIMER_CHANNEL, {
      name: ar.notify.channelTimers,
      importance: AndroidImportance.HIGH,
    }).catch(() => undefined);
  }
}
