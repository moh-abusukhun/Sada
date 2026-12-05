import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import TabsLayout from '../../../app/(tabs)/_layout';
import CoachScreen from '../../../app/(tabs)/coach';
import TodayScreen from '../../../app/(tabs)/index';
import InsightScreen from '../../../app/(tabs)/insight';
import JournalScreen from '../../../app/(tabs)/journal';
import SettingsScreen from '../../../app/settings/index';
import { ar } from '../../copy/ar';
import { makeRepos } from '../../test/renderWithStore';
import { makeTestRoot } from '../../test/TestRoot';

async function routes() {
  const { repos, db } = await makeRepos();
  return { ...routeMap, _layout: makeTestRoot(repos, db) };
}

const routeMap = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': TodayScreen,
  '(tabs)/journal': JournalScreen,
  '(tabs)/coach': CoachScreen,
  '(tabs)/insight': InsightScreen,
  'settings/index': SettingsScreen,
};

function at(h: number) {
  jest.useFakeTimers({ now: new Date(2026, 11, 6, h, 30), advanceTimers: true });
}

afterEach(() => jest.useRealTimers());

describe('P0 app shell', () => {
  it('shows the four tabs, the wordmark and the 04:00-rollover date', async () => {
    at(2); // 02:30 on 6 Dec still belongs to Saturday 5 Dec, and it is evening.
    await renderRouter(await routes(), { initialUrl: '/' });
    for (const label of Object.values(ar.tabs)) expect(screen.getByRole('tab', { name: label })).toBeTruthy();
    expect(screen.getByText(ar.brand)).toBeTruthy();
    expect(screen.getByText(/السبت/)).toBeTruthy();
    expect(screen.getByText(ar.phases.evening.hello)).toBeTruthy();
    expect(screen.getByText(ar.save.ok)).toBeTruthy();
  });

  it('opens Today on the clock phase and switches with the segmented control', async () => {
    at(9);
    await renderRouter(await routes(), { initialUrl: '/' });
    expect(screen.getByText(ar.phases.morning.hello)).toBeTruthy();
    expect(screen.getByRole('radio', { name: ar.phases.morning.label })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: ar.phases.day.label }));
    expect(screen.getByText(ar.phases.day.hello)).toBeTruthy();
  });

  it('honours the ?phase= deep link used by reminders', async () => {
    at(9);
    await renderRouter(await routes(), { initialUrl: '/?phase=evening' });
    expect(screen.getByText(ar.phases.evening.hello)).toBeTruthy();
  });

  it('navigates between tabs and to settings', async () => {
    at(13);
    const r = await renderRouter(await routes(), { initialUrl: '/' });
    await fireEvent.press(screen.getByRole('tab', { name: ar.tabs.journal }));
    expect(r.getPathname()).toBe('/journal');
    expect(screen.getByText(ar.journal.emptyTitle)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(ar.settings.open));
    expect(r.getPathname()).toBe('/settings');
    expect(screen.getByText(ar.settings.title)).toBeTruthy();
  });
});
