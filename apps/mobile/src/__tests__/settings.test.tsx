import * as Notifications from 'expo-notifications';
import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import * as Sharing from 'expo-sharing';
import SettingsScreen from '../../app/settings/index';
import { ar } from '../copy/ar';
import { BACKUP_REMINDER_ID } from '../services/backupReminder';
import { makeRepos } from '../test/renderWithStore';
import { makeTestRoot } from '../test/TestRoot';

jest.mock('expo-notifications', () => ({
  getPermissionsAsync: jest.fn(async () => ({ granted: false, canAskAgain: true })),
  requestPermissionsAsync: jest.fn(async () => ({ granted: true })),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  cancelScheduledNotificationAsync: jest.fn(async () => undefined),
  setNotificationHandler: jest.fn(),
  SchedulableTriggerInputTypes: { WEEKLY: 'weekly' },
}));

const written: string[] = [];
jest.mock('expo-file-system', () => ({
  Paths: { cache: 'file:///cache' },
  File: class {
    uri: string;
    exists = false;
    constructor(dir: string, name: string) {
      this.uri = `${dir}/${name}`;
    }
    create() {}
    delete() {}
    write(s: string) {
      written.push(s);
    }
  },
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));

async function open() {
  const ctx = await makeRepos();
  await renderRouter(
    { _layout: makeTestRoot(ctx.repos, ctx.db), 'settings/index': SettingsScreen },
    { initialUrl: '/settings' },
  );
  return ctx;
}

describe('F-23 export and weekly backup reminder (settings)', () => {
  it('exports a JSON backup through the share sheet and records when', async () => {
    const { repos } = await open();
    await repos.days.patch('2026-12-05', { wake: 'نسخة' });
    expect(await screen.findByText(ar.data.never)).toBeTruthy();
    await fireEvent.press(screen.getByText(ar.data.export));
    await waitFor(() => expect(Sharing.shareAsync).toHaveBeenCalledTimes(1));
    const [uri, options] = jest.mocked(Sharing.shareAsync).mock.calls[0];
    expect(uri).toMatch(/^file:\/\/\/cache\/sada-\d{4}-\d{2}-\d{2}\.json$/);
    expect(options).toMatchObject({ mimeType: 'application/json', UTI: 'public.json' });
    const json = JSON.parse(written[0]);
    expect(json.format).toBe('sada-export');
    expect(json.tables.day[0].wake).toBe('نسخة');
    await waitFor(async () => expect(await repos.settings.get('last_export_at')).not.toBeNull());
    expect(await screen.findByText(/آخر نسخة/)).toBeTruthy();
  });

  it('schedules a weekly reminder after asking permission, and cancels it', async () => {
    const { repos } = await open();
    const toggle = await screen.findByLabelText(ar.data.weekly);
    await fireEvent(toggle, 'onValueChange', true);
    await waitFor(() => expect(Notifications.scheduleNotificationAsync).toHaveBeenCalled());
    expect(Notifications.requestPermissionsAsync).toHaveBeenCalled();
    expect(jest.mocked(Notifications.scheduleNotificationAsync).mock.calls[0][0]).toMatchObject({
      identifier: BACKUP_REMINDER_ID,
      trigger: { type: 'weekly', weekday: 6, hour: 10, minute: 0 },
    });
    await waitFor(async () => expect(await repos.settings.get('backup_reminder')).toBe(true));
    expect(screen.getByText(ar.data.weeklyWhen)).toBeTruthy();

    await fireEvent(toggle, 'onValueChange', false);
    await waitFor(() =>
      expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(BACKUP_REMINDER_ID),
    );
    await waitFor(async () => expect(await repos.settings.get('backup_reminder')).toBe(false));
  });

  it('explains when notifications are not allowed', async () => {
    jest.mocked(Notifications.requestPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
    await open();
    await fireEvent(await screen.findByLabelText(ar.data.weekly), 'onValueChange', true);
    expect(await screen.findByText(ar.data.weeklyDenied)).toBeTruthy();
  });
});
