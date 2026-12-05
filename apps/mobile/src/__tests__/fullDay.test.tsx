import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import TabsLayout from '../../app/(tabs)/_layout';
import CoachScreen from '../../app/(tabs)/coach';
import TodayScreen from '../../app/(tabs)/index';
import InsightScreen from '../../app/(tabs)/insight';
import JournalScreen from '../../app/(tabs)/journal';
import { ar } from '../copy/ar';
import { makeRepos } from '../test/renderWithStore';
import { makeTestRoot } from '../test/TestRoot';

/**
 * Phase 1 exit criterion, run through the real tabs and Today screen over
 * real SQL: morning → day → evening → next morning shows last night's question.
 * (Stands in for the Maestro flow until an emulator runs in CI.)
 */
describe('P1 full day', () => {
  afterEach(() => jest.useRealTimers());

  it('carries the evening question into the next morning', async () => {
    jest.useFakeTimers({ now: new Date(2026, 11, 5, 7, 30), advanceTimers: true });
    const { repos, db } = await makeRepos();
    await renderRouter(
      {
        _layout: makeTestRoot(repos, db),
        '(tabs)/_layout': TabsLayout,
        '(tabs)/index': TodayScreen,
        '(tabs)/journal': JournalScreen,
        '(tabs)/coach': CoachScreen,
        '(tabs)/insight': InsightScreen,
      },
      { initialUrl: '/' },
    );

    // Morning: first thought and a plan saved as a habit.
    expect(await screen.findByText(ar.morning.wake.noQuestion)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(ar.morning.wake.field), 'رأيت طريقًا');
    await fireEvent.changeText(screen.getByLabelText(ar.morning.plan.cue), 'جلست إلى المكتب');
    await fireEvent.changeText(screen.getByLabelText(ar.morning.plan.action), 'أكتب سطرًا واحدًا');
    await fireEvent.press(screen.getByText(ar.morning.plan.save));
    expect(await screen.findByText(ar.morning.plan.saved)).toBeTruthy();

    // Day: record evidence for that habit.
    await fireEvent.press(screen.getByRole('radio', { name: ar.phases.day.label }));
    const habit = ar.day.evidence.habit('جلست إلى المكتب', 'أكتب سطرًا واحدًا');
    await fireEvent.press(await screen.findByLabelText(`${ar.day.evidence.did}: ${habit}`));
    expect(await screen.findByText(ar.day.evidence.progress(1))).toBeTruthy();

    // Evening: the harvest reflects the day; leave a question for the night.
    await fireEvent.press(screen.getByRole('radio', { name: ar.phases.evening.label }));
    expect(await screen.findByText(ar.evening.harvest.evidence(1))).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(ar.evening.question.field), 'ما أول خطوة في المشروع؟');

    // 02:00 is still the same day (04:00 rollover)…
    await act(async () => {
      jest.setSystemTime(new Date(2026, 11, 6, 2, 0));
      jest.advanceTimersByTime(31_000);
    });
    expect(screen.getByText(/السبت/)).toBeTruthy();

    // …and at 07:00 the new day opens on Morning with last night's question.
    await act(async () => {
      jest.setSystemTime(new Date(2026, 11, 6, 7, 0));
      jest.advanceTimersByTime(31_000);
    });
    expect(await screen.findByText(/الأحد/)).toBeTruthy();
    expect(await screen.findByText('ما أول خطوة في المشروع؟')).toBeTruthy();
    expect(screen.getByText(ar.phases.morning.hello)).toBeTruthy();

    await waitFor(async () => expect((await repos.days.get('2026-12-05'))?.wake).toBe('رأيت طريقًا'));
  });
});
