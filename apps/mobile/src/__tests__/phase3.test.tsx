import * as LocalAuthentication from 'expo-local-authentication';
import * as Notifications from 'expo-notifications';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import { AppState, type AppStateStatus } from 'react-native';
import TabsLayout from '../../app/(tabs)/_layout';
import CoachScreen from '../../app/(tabs)/coach';
import TodayScreen from '../../app/(tabs)/index';
import InsightScreen from '../../app/(tabs)/insight';
import JournalScreen from '../../app/(tabs)/journal';
import SettingsScreen from '../../app/settings/index';
import { ar } from '../copy/ar';
import { IncubationCard } from '../features/day/IncubationCard';
import { NapCard } from '../features/day/NapCard';
import { RELOCK_AFTER_MS } from '../features/lock/AppLock';
import type { Repositories } from '../repositories';
import { buildExport } from '../services/exportData';
import { pickBackupText } from '../services/pickBackup';
import { useNotificationDeepLinks } from '../services/deepLinks';
import { makeRepos, renderWithStore } from '../test/renderWithStore';
import { makeTestRoot } from '../test/TestRoot';

jest.mock('../services/pickBackup', () => ({ pickBackupText: jest.fn() }));

const scheduled = (Notifications as unknown as { __scheduled: Map<string, Notifications.NotificationRequestInput> })
  .__scheduled;

const routeMap = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': TodayScreen,
  '(tabs)/journal': JournalScreen,
  '(tabs)/coach': CoachScreen,
  '(tabs)/insight': InsightScreen,
  'settings/index': SettingsScreen,
};

async function app(url: string, seed?: (r: Repositories) => Promise<void>) {
  const ctx = await makeRepos();
  if (seed) await seed(ctx.repos);
  const r = await renderRouter({ ...routeMap, _layout: makeTestRoot(ctx.repos, ctx.db) }, { initialUrl: url });
  return { ...ctx, router: r };
}

beforeEach(() => {
  jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted: true } as never);
  jest.mocked(LocalAuthentication.authenticateAsync).mockResolvedValue({ success: true });
  jest.mocked(LocalAuthentication.getEnrolledLevelAsync).mockResolvedValue(3 as never);
});
afterEach(() => jest.useRealTimers());

describe('F-18 reminders in Settings', () => {
  it('turns the morning reminder on, then moves it', async () => {
    const { repos } = await app('/settings');
    await fireEvent(await screen.findByRole('switch', { name: ar.reminders.morning }), 'valueChange', true);
    await waitFor(() => expect(scheduled.get('reminder-morning')?.trigger).toMatchObject({ hour: 7, minute: 0 }));
    const picker = screen.getByTestId(`time-${ar.reminders.time(ar.reminders.morning)}`);
    await fireEvent(picker, 'valueChange', { nativeEvent: {} }, new Date(2026, 0, 1, 6, 15));
    await waitFor(() => expect(scheduled.get('reminder-morning')?.trigger).toMatchObject({ hour: 6, minute: 15 }));
    expect(await repos.settings.get('morning_reminder')).toEqual({ on: true, time: '06:15' });
    expect(scheduled.has('reminder-evening')).toBe(false);
  });

  it('explains when notifications are not allowed', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false, canAskAgain: false } as never);
    await app('/settings');
    await fireEvent(await screen.findByRole('switch', { name: ar.reminders.evening }), 'valueChange', true);
    expect(await screen.findByText(ar.data.weeklyDenied)).toBeTruthy();
    expect(scheduled.size).toBe(0);
  });

  it('opens the segment a tapped reminder points to', async () => {
    jest.mocked(Notifications.getLastNotificationResponse).mockReturnValueOnce({
      notification: {
        date: 1,
        request: { identifier: 'reminder-evening', content: { data: { url: '/?phase=evening' } } },
      },
    } as never);
    const { repos, db } = await makeRepos();
    const Root = makeTestRoot(repos, db);
    function Layout() {
      useNotificationDeepLinks();
      return <Root />;
    }
    jest.useFakeTimers({ now: new Date(2026, 11, 5, 9, 0), advanceTimers: true });
    const r = await renderRouter({ ...routeMap, _layout: Layout }, { initialUrl: '/' });
    expect(await screen.findByText(ar.phases.evening.hello)).toBeTruthy();
    expect(r.getSearchParams()).toMatchObject({ phase: 'evening' });
  });
});

describe('F-07 nap notification', () => {
  it('schedules the nap-end alert for the end of the nap and cancels it with the nap', async () => {
    await renderWithStore(<NapCard />);
    const before = Date.now();
    await fireEvent.press(await screen.findByText(ar.day.nap.start));
    await waitFor(() => expect(scheduled.has('nap-end')).toBe(true));
    const req = scheduled.get('nap-end')!;
    expect(req.content).toMatchObject({ title: ar.day.nap.title, body: ar.day.nap.over, data: { url: '/?phase=day' } });
    const at = (req.trigger as { date: number }).date;
    expect(at - before).toBeGreaterThanOrEqual(5 * 60_000);
    expect(at - before).toBeLessThan(5 * 60_000 + 2_000);
    await fireEvent.press(screen.getByText(ar.common.cancel));
    await waitFor(() => expect(scheduled.has('nap-end')).toBe(false));
  });

  it('says so when notifications are off, and still runs the timer', async () => {
    jest.mocked(Notifications.getPermissionsAsync).mockResolvedValue({ granted: false, canAskAgain: false } as never);
    await renderWithStore(<NapCard />);
    await fireEvent.press(await screen.findByText(ar.day.nap.start));
    expect(await screen.findByText(ar.day.nap.notifyOff)).toBeTruthy();
    expect(screen.getByText('05:00')).toBeTruthy();
  });
});

describe('F-06 incubation alerts', () => {
  it('calls you back at the end of the prep and of the break, and stops when you return', async () => {
    await renderWithStore(<IncubationCard />);
    await fireEvent.changeText(await screen.findByLabelText(ar.day.incub.problem), 'مشكلة');
    await fireEvent.press(screen.getByText(ar.day.incub.start));
    await waitFor(() => expect(scheduled.get('incubation-end')?.content.body).toBe(ar.day.incub.prepOver));
    await fireEvent.press(screen.getByText(ar.day.incub.leave));
    await waitFor(() => expect(scheduled.get('incubation-end')?.content.body).toBe(ar.day.incub.breakOver));
    await fireEvent.press(screen.getByText(ar.day.incub.back));
    await waitFor(() => expect(scheduled.has('incubation-end')).toBe(false));
  });
});

describe('F-23 delete everything and import in Settings', () => {
  it('needs the typed word, then deletes every row', async () => {
    const { repos } = await app('/settings', async (r) => {
      await r.days.patch('2026-12-05', { wake: 'سيُحذف' });
      await r.settings.set('name', 'محمد');
    });
    await fireEvent.press(await screen.findByText(ar.data.deleteTitle));
    const confirm = screen.getByRole('button', { name: ar.data.deleteNow });
    expect(confirm).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText(ar.data.deleteConfirm), 'لا');
    expect(screen.getByRole('button', { name: ar.data.deleteNow })).toBeDisabled();
    await fireEvent.changeText(screen.getByLabelText(ar.data.deleteConfirm), ar.data.deleteWord);
    await fireEvent.press(screen.getByRole('button', { name: ar.data.deleteNow }));
    expect(await screen.findByText(ar.data.deleted)).toBeTruthy();
    expect(await repos.days.get('2026-12-05')).toBeNull();
    expect(await repos.settings.get('name')).toBe('');
    expect(screen.getByLabelText(ar.profile.field).props.value).toBe('');
  });

  it('imports a backup file and shows what changed', async () => {
    const src = await makeRepos();
    await src.repos.days.patch('2026-12-01', { wake: 'من النسخة' });
    await src.repos.settings.set('name', 'سارة');
    jest.mocked(pickBackupText).mockResolvedValueOnce(JSON.stringify(await buildExport(src.db, new Date())));
    const { repos } = await app('/settings');
    await fireEvent.press(await screen.findByText(ar.data.import));
    expect(await screen.findByText(ar.data.imported(2, 0))).toBeTruthy();
    expect((await repos.days.get('2026-12-01'))?.wake).toBe('من النسخة');
    await waitFor(() => expect(screen.getByLabelText(ar.profile.field).props.value).toBe('سارة'));
  });

  it('shows why a file was refused', async () => {
    jest.mocked(pickBackupText).mockResolvedValueOnce('not json');
    await app('/settings');
    await fireEvent.press(await screen.findByText(ar.data.import));
    expect(await screen.findByText(ar.data.importErrors.not_json)).toBeTruthy();
  });
});

describe('F-23 app lock', () => {
  it('turns on only after a successful check', async () => {
    jest.mocked(LocalAuthentication.authenticateAsync).mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    const { repos } = await app('/settings');
    const sw = await screen.findByRole('switch', { name: ar.lock.title });
    await fireEvent(sw, 'valueChange', true);
    expect(await screen.findByText(ar.lock.failed)).toBeTruthy();
    expect(await repos.settings.get('app_lock')).toBe(false);
    await fireEvent(sw, 'valueChange', true);
    await waitFor(async () => expect(await repos.settings.get('app_lock')).toBe(true));
  });

  it('explains when the device has no Face ID or passcode', async () => {
    jest.mocked(LocalAuthentication.getEnrolledLevelAsync).mockResolvedValue(0 as never);
    await app('/settings');
    await fireEvent(await screen.findByRole('switch', { name: ar.lock.title }), 'valueChange', true);
    expect(await screen.findByText(ar.lock.unavailable)).toBeTruthy();
  });

  it('hides the app until unlocked, and locks again after a minute away', async () => {
    const handlers = new Set<(s: AppStateStatus) => void>();
    const onChange = (s: AppStateStatus) => handlers.forEach((fn) => fn(s));
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_, fn) => {
      const h = fn as (s: AppStateStatus) => void;
      handlers.add(h);
      return { remove: () => handlers.delete(h) } as never;
    });
    jest.mocked(LocalAuthentication.authenticateAsync).mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    await app('/', (r) => r.settings.set('app_lock', true));
    expect(await screen.findByText(ar.lock.locked)).toBeTruthy();
    expect(await screen.findByText(ar.lock.failed)).toBeTruthy();
    expect(screen.queryByRole('tab', { name: ar.tabs.today })).toBeNull();
    await fireEvent.press(screen.getByText(ar.lock.unlock));
    await waitFor(() => expect(screen.queryByText(ar.lock.locked)).toBeNull());
    expect(screen.getByRole('tab', { name: ar.tabs.today })).toBeTruthy();

    // A short trip away does not lock…
    await act(async () => onChange('background'));
    await act(async () => onChange('active'));
    expect(screen.queryByText(ar.lock.locked)).toBeNull();
    // …a minute does (and asks again; cancelled here so the lock stays up).
    jest.mocked(LocalAuthentication.authenticateAsync).mockResolvedValueOnce({ success: false, error: 'user_cancel' });
    const now = Date.now();
    await act(async () => onChange('background'));
    jest.spyOn(Date, 'now').mockReturnValue(now + RELOCK_AFTER_MS + 1);
    await act(async () => onChange('active'));
    expect(await screen.findByText(ar.lock.locked)).toBeTruthy();
    jest.mocked(Date.now).mockRestore();
    spy.mockRestore();
  });
});
