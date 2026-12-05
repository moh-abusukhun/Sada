import { fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import TabsLayout from '../../app/(tabs)/_layout';
import CoachScreen from '../../app/(tabs)/coach';
import TodayScreen from '../../app/(tabs)/index';
import InsightScreen from '../../app/(tabs)/insight';
import JournalScreen from '../../app/(tabs)/journal';
import { ar } from '../copy/ar';
import { formatDayLong } from '../domain/format';
import type { Repositories } from '../repositories';
import { makeRepos } from '../test/renderWithStore';
import { makeTestRoot } from '../test/TestRoot';

const routeMap = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': TodayScreen,
  '(tabs)/journal': JournalScreen,
  '(tabs)/coach': CoachScreen,
  '(tabs)/insight': InsightScreen,
};

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 5, 21, 0), advanceTimers: true }));
afterEach(() => jest.useRealTimers());

async function seeded(seed?: (r: Repositories) => Promise<void>) {
  const { repos, db } = await makeRepos();
  if (seed) await seed(repos);
  return { routes: { ...routeMap, _layout: makeTestRoot(repos, db) }, repos };
}

async function seedWeek(r: Repositories) {
  await r.days.patch('2026-12-05', { wake: 'استيقظت على فكرة', question: 'كيف أبدأ؟' });
  await r.days.patch('2026-12-03', { writing: 'كتابة حرة' });
  await r.days.patch('2026-12-02', { wake: '   ' }); // blank: not a journal day
  const h = await r.habits.create({ cue: 'أشرب القهوة', action: 'أقرأ صفحة', createdDate: '2026-12-01' });
  await r.evidence.add(h.id, '2026-12-05', 2);
  await r.evidence.add(h.id, '2026-12-04', 1);
  await r.captures.add('2026-12-01', 'فكرة عابرة');
}

describe('F-15 Journal', () => {
  it('lists days with content newest first, the newest open, others closed', async () => {
    const { routes } = await seeded(seedWeek);
    await renderRouter(routes, { initialUrl: '/journal' });
    const days = (
      [
        ['2026-12-05', 2],
        ['2026-12-04', 1],
        ['2026-12-03', 0],
        ['2026-12-01', 0],
      ] as const
    ).map(([d, n]) => `${formatDayLong(d)}، ${ar.journal.evidenceChip(n)}`);
    const headers = await screen.findAllByRole('button', { name: /الأدلة/ });
    expect(headers.map((b) => b.props.accessibilityLabel)).toEqual(days);
    expect(screen.queryByText(formatDayLong('2026-12-02'))).toBeNull();
    // Newest is open.
    expect(screen.getByText('استيقظت على فكرة')).toBeTruthy();
    expect(screen.getByText('كيف أبدأ؟')).toBeTruthy();
    expect(screen.queryByText('كتابة حرة')).toBeNull();
    // Evidence-only day says so when opened; capture day shows the capture.
    await fireEvent.press(headers[1]);
    expect(screen.getByText(ar.journal.onlyEvidence)).toBeTruthy();
    await fireEvent.press(headers[3]);
    expect(screen.getByText('فكرة عابرة')).toBeTruthy();
    // Closing the newest hides its rows.
    await fireEvent.press(headers[0]);
    expect(screen.queryByText('استيقظت على فكرة')).toBeNull();
  });

  it('shows the empty state with no data', async () => {
    const { routes } = await seeded();
    await renderRouter(routes, { initialUrl: '/journal' });
    expect(await screen.findByText(ar.journal.emptyTitle)).toBeTruthy();
  });
});

describe('F-17 Insight', () => {
  it('shows the week, totals, habit curve and empty calibration', async () => {
    const { routes } = await seeded(seedWeek);
    await renderRouter(routes, { initialUrl: '/insight' });
    expect(await screen.findByText(ar.insight.week.title)).toBeTruthy();
    // 4 practice days, 3 evidence, 1 habit.
    expect(screen.getByLabelText(`4 ${ar.insight.week.practiceDays}`)).toBeTruthy();
    expect(screen.getByLabelText(`3 ${ar.insight.week.evidence}`)).toBeTruthy();
    expect(screen.getByLabelText(`1 ${ar.insight.week.habits}`)).toBeTruthy();
    expect(screen.getByTestId('week-2026-12-05').props.accessibilityLabel).toBe(
      ar.insight.week.columnLabel(formatDayLong('2026-12-05'), 2, true, true),
    );
    expect(screen.getByTestId('week-2026-11-29')).toBeTruthy();
    expect(screen.getByText(ar.insight.curve.meta(2, formatDayLong('2026-12-01')))).toBeTruthy();
    expect(screen.getByText('إذا أشرب القهوة، فسوف أقرأ صفحة')).toBeTruthy();
    expect(screen.getByText(ar.insight.calibration.empty)).toBeTruthy();
    expect(screen.getByText(ar.insight.patterns.notYet)).toBeTruthy();
  });

  it('shows hunch calibration and the last saved pattern analysis', async () => {
    const { routes } = await seeded(async (r) => {
      for (const [conf, res] of [
        [90, 'hit'],
        [80, 'miss'],
        [60, 'hit'],
      ] as const) {
        const h = await r.hunches.add({ text: 't', confidence: conf, createdDate: '2026-12-04' });
        await r.hunches.resolve(h.id, res, '2026-12-05');
      }
      await r.hunches.add({ text: 'open', confidence: 50, createdDate: '2026-12-05' });
      await r.insights.add('نمط متكرر', '2026-12-04');
    });
    await renderRouter(routes, { initialUrl: '/insight' });
    expect(await screen.findByLabelText(`67% ${ar.insight.calibration.overall}`)).toBeTruthy();
    expect(screen.getByLabelText(`1 من 2 ${ar.insight.calibration.high}`)).toBeTruthy();
    expect(screen.getByLabelText(`1 من 1 ${ar.insight.calibration.low}`)).toBeTruthy();
    expect(screen.getByText('نمط متكرر')).toBeTruthy();
    expect(screen.getByText(ar.insight.patterns.last(formatDayLong('2026-12-04')))).toBeTruthy();
    expect(screen.getByText(ar.insight.curve.empty)).toBeTruthy();
  });

  it('reloads when the tab is focused again after writing on Today', async () => {
    const { routes, repos } = await seeded();
    await renderRouter(routes, { initialUrl: '/insight' });
    expect(await screen.findByLabelText(`0 ${ar.insight.week.practiceDays}`)).toBeTruthy();
    await fireEvent.press(screen.getByRole('tab', { name: ar.tabs.today }));
    await repos.days.patch('2026-12-05', { writing: 'x' });
    await fireEvent.press(screen.getByRole('tab', { name: ar.tabs.insight }));
    expect(await screen.findByLabelText(`1 ${ar.insight.week.practiceDays}`)).toBeTruthy();
  });
});
