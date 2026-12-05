import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

/** The only places a notification may open. Anything else is ignored. */
const ALLOWED = new Set(['/', '/?phase=morning', '/?phase=day', '/?phase=evening', '/settings']);

export function safeAppUrl(url: unknown): string | null {
  return typeof url === 'string' && ALLOWED.has(url) ? url : null;
}

const handled = new Set<string>();

function open(response: Notifications.NotificationResponse | null | undefined) {
  if (!response) return;
  const key = `${response.notification.request.identifier}:${response.notification.date}`;
  if (handled.has(key)) return;
  handled.add(key);
  const url = safeAppUrl(response.notification.request.content.data?.url);
  if (url) go(url, 0);
}

/** On a cold start the navigator may not be ready yet: retry briefly. */
function go(url: string, attempt: number) {
  try {
    router.navigate(url as never);
  } catch {
    if (attempt < 10) setTimeout(() => go(url, attempt + 1), 200);
  }
}

/**
 * F-18: a tapped reminder opens Today on the right segment, both when it
 * launched the app (cold start) and while the app is running.
 */
export function useNotificationDeepLinks(): void {
  useEffect(() => {
    open(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    return () => sub.remove();
  }, []);
}
