import * as Notifications from 'expo-notifications';
import { createRepositories } from '../../repositories';
import { openTestDb, testDeps } from '../../test/testDb';
import { safeAppUrl } from '../deepLinks';
import { applyReminder, formatTime, parseTime, syncReminders } from '../reminders';
import { cancelTimerAlert, isTimerOnScreen, scheduleTimerAlert, setTimerOnScreen } from '../timerAlerts';

const scheduled = (Notifications as unknown as { __scheduled: Map<string, Notifications.NotificationRequestInput> })
  .__scheduled;

describe('F-18 daily reminders', () => {
  it('parses and formats times', () => {
    expect(parseTime('07:05')).toEqual({ hour: 7, minute: 5 });
    expect(formatTime(21, 0)).toBe('21:00');
  });

  it('schedules a daily notification that opens the right segment, and cancels it when off', async () => {
    await applyReminder('evening', { on: true, time: '21:30' });
    expect(scheduled.get('reminder-evening')).toMatchObject({
      content: { data: { url: '/?phase=evening' } },
      trigger: { type: 'daily', hour: 21, minute: 30 },
    });
    await applyReminder('evening', { on: true, time: '22:15' });
    expect(scheduled.get('reminder-evening')?.trigger).toMatchObject({ hour: 22, minute: 15 });
    expect(scheduled.size).toBe(1);
    await applyReminder('evening', { on: false, time: '22:15' });
    expect(scheduled.has('reminder-evening')).toBe(false);
  });

  it('re-applies saved reminders at launch only if notifications are allowed', async () => {
    const db = await openTestDb();
    const repos = createRepositories(db, testDeps());
    await repos.settings.set('morning_reminder', { on: true, time: '06:30' });
    await repos.settings.set('backup_reminder', true);
    await syncReminders(repos);
    expect(scheduled.size).toBe(0);
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValueOnce({ granted: true } as never);
    await syncReminders(repos);
    expect([...scheduled.keys()].sort()).toEqual(['backup-weekly', 'reminder-morning']);
    expect(scheduled.get('reminder-morning')?.trigger).toMatchObject({ hour: 6, minute: 30 });
  });
});

describe('notification links', () => {
  it('only opens known places', () => {
    expect(safeAppUrl('/?phase=morning')).toBe('/?phase=morning');
    expect(safeAppUrl('/settings')).toBe('/settings');
    expect(safeAppUrl('https://evil.example')).toBeNull();
    expect(safeAppUrl('/?phase=night')).toBeNull();
    expect(safeAppUrl(42)).toBeNull();
  });
});

describe('F-06/F-07 timer alerts', () => {
  it('schedules a one-off alert at the end time, asking for permission if needed', async () => {
    const ok = await scheduleTimerAlert('nap', 123_456, { title: 't', body: 'b', url: '/?phase=day' });
    expect(ok).toBe(true);
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalled();
    expect(scheduled.get('nap-end')).toMatchObject({ trigger: { type: 'date', date: 123_456 } });
    await cancelTimerAlert('nap');
    expect(scheduled.size).toBe(0);
  });

  it('reports when notifications are refused', async () => {
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
    expect(await scheduleTimerAlert('nap', 1, { title: 't', body: 'b', url: '/' })).toBe(false);
    expect(scheduled.size).toBe(0);
  });

  it('remembers which timer card is on screen', () => {
    setTimerOnScreen('incubation', true);
    expect(isTimerOnScreen('incubation-end')).toBe(true);
    setTimerOnScreen('incubation', false);
    expect(isTimerOnScreen('incubation-end')).toBe(false);
  });
});
