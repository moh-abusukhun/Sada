import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import type { TestInstance } from 'test-renderer';
import TabsLayout from '../../app/(tabs)/_layout';
import CoachScreen from '../../app/(tabs)/coach';
import TodayScreen from '../../app/(tabs)/index';
import InsightScreen from '../../app/(tabs)/insight';
import JournalScreen from '../../app/(tabs)/journal';
import SettingsScreen from '../../app/settings/index';
import VoiceSetupScreen from '../../app/settings/voice';
import { ar } from '../copy/ar';
import { makeRepos } from '../test/renderWithStore';
import { makeTestRoot } from '../test/TestRoot';

const routeMap = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': TodayScreen,
  '(tabs)/journal': JournalScreen,
  '(tabs)/coach': CoachScreen,
  '(tabs)/insight': InsightScreen,
  'settings/index': SettingsScreen,
  'settings/voice': VoiceSetupScreen,
};

function text(node: TestInstance | string): string {
  if (typeof node === 'string') return node;
  return node.children.map(text).join('');
}

/** Every control a screen reader can reach must say what it is (DESIGN.md §6). */
function unnamedControls(): string[] {
  const roles = ['button', 'switch', 'radio', 'tab', 'adjustable'];
  const bad: string[] = [];
  for (const role of roles) {
    for (const el of screen.queryAllByRole(role)) {
      const name = (el.props.accessibilityLabel as string | undefined) ?? text(el);
      if (!name.trim()) bad.push(`${role}: ${el.type}`);
    }
  }
  return bad;
}

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 5, 9, 0), advanceTimers: true }));
afterEach(() => jest.useRealTimers());

describe('accessibility: every control has a name', () => {
  it.each(['/?phase=morning', '/?phase=day', '/?phase=evening', '/journal', '/coach', '/insight', '/settings', '/settings/voice'])(
    '%s',
    async (url) => {
      const { repos, db } = await makeRepos();
      await repos.affirmations.add('أنا هادئ');
      await repos.days.patch('2026-12-05', { wake: 'حلم' });
      await renderRouter({ ...routeMap, _layout: makeTestRoot(repos, db) }, { initialUrl: url });
      await screen.findAllByRole(url.startsWith('/settings') ? 'button' : 'tab');
      // Let each screen finish reading the database.
      await act(async () => jest.advanceTimersByTime(300));
      if (url.startsWith('/?')) {
        await fireEvent.press(screen.getByRole('button', { name: `${ar.sound.title}: ${ar.sound.chip.off}` }));
      }
      expect(unnamedControls()).toEqual([]);
    },
  );
});
