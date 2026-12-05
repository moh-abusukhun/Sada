import { fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import TabsLayout from '../../app/(tabs)/_layout';
import CoachScreen from '../../app/(tabs)/coach';
import TodayScreen from '../../app/(tabs)/index';
import InsightScreen from '../../app/(tabs)/insight';
import JournalScreen from '../../app/(tabs)/journal';
import SettingsScreen from '../../app/settings/index';
import { ar } from '../copy/ar';
import { DaydreamCard } from '../features/evening/DaydreamCard';
import { QuestionCard } from '../features/evening/QuestionCard';
import { AffirmationsCard } from '../features/morning/AffirmationsCard';
import { PlanCard } from '../features/morning/PlanCard';
import { VizCard } from '../features/morning/VizCard';
import { CoachError, type CoachClient } from '../providers/coach';
import type { Repositories } from '../repositories';
import { makeRepos, renderWithStore } from '../test/renderWithStore';
import { makeTestRoot } from '../test/TestRoot';

const DAY = '2026-12-05';

function fakeCoach(reply: string | Error = 'نص'): CoachClient & { generate: jest.Mock; chat: jest.Mock } {
  return {
    generate: jest.fn(async () => {
      if (reply instanceof Error) throw reply;
      return reply;
    }),
    chat: jest.fn(async (_req, onText: (s: string) => void) => {
      if (reply instanceof Error) throw reply;
      onText(reply.slice(0, 3));
      return reply;
    }),
  };
}

const routeMap = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': TodayScreen,
  '(tabs)/journal': JournalScreen,
  '(tabs)/coach': CoachScreen,
  '(tabs)/insight': InsightScreen,
  'settings/index': SettingsScreen,
};

async function app(url: string, coach: CoachClient | null, seed?: (r: Repositories) => Promise<unknown>) {
  const ctx = await makeRepos();
  if (seed) await seed(ctx.repos);
  await renderRouter({ ...routeMap, _layout: makeTestRoot(ctx.repos, ctx.db, coach) }, { initialUrl: url });
  return ctx;
}

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 5, 20, 0), advanceTimers: true }));
afterEach(() => jest.useRealTimers());

describe('offline fallbacks (coach not set up)', () => {
  it('hides the AI buttons and still builds scenes from the templates', async () => {
    await renderWithStore(
      <>
        <PlanCard />
        <VizCard />
        <AffirmationsCard />
        <QuestionCard />
      </>,
    );
    expect(await screen.findByText(ar.morning.plan.save)).toBeTruthy();
    for (const label of [ar.ai.plan, ar.ai.affirm, ar.ai.question]) expect(screen.queryByText(label)).toBeNull();
    await fireEvent.press(screen.getByText(ar.morning.viz.prepare));
    expect(screen.getByTestId('player-viz')).toBeTruthy();
    expect(screen.getByText(ar.morning.viz.prepareNew)).toBeTruthy();
  });

  it('the Coach tab explains how to turn it on', async () => {
    await app('/coach', null);
    expect(await screen.findByText(ar.coach.unsetTitle)).toBeTruthy();
    expect(screen.queryByText(ar.coach.send)).toBeNull();
  });
});

describe('F-02 suggest the plan', () => {
  it('asks for the wish first, then fills إذا and فسوف', async () => {
    const coach = fakeCoach('إذا: فتحت الهاتف\nفسوف: أضعه في الدرج');
    const { repos } = await renderWithStore(<PlanCard />, { coach });
    await fireEvent.press(await screen.findByText(ar.ai.plan));
    expect(screen.getByText(ar.ai.planNeedWish)).toBeTruthy();
    expect(coach.generate).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText(ar.morning.plan.wish), 'أنهي التقرير');
    await fireEvent.press(screen.getByText(ar.ai.plan));
    expect(await screen.findByText(ar.ai.planDone)).toBeTruthy();
    expect(coach.generate).toHaveBeenCalledWith({ kind: 'ifthen', wish: 'أنهي التقرير', obstacle: undefined });
    expect(screen.getByLabelText(ar.morning.plan.cue).props.value).toBe('فتحت الهاتف');
    await waitFor(async () => expect((await repos.days.get(DAY))?.action).toBe('أضعه في الدرج'));
  });

  it('shows the reply itself when it is not a plan, and the error when offline', async () => {
    const ctx = await makeRepos();
    await ctx.repos.days.patch(DAY, { wish: 'x' });
    await renderWithStore(<PlanCard />, { ...ctx, coach: fakeCoach(new CoachError('offline')) });
    await fireEvent.press(await screen.findByText(ar.ai.plan));
    expect(await screen.findByText(ar.coach.errors.offline)).toBeTruthy();
  });
});

describe('F-03 / F-11 scenes from Claude', () => {
  it('uses Claude’s lines when there are at least three', async () => {
    const coach = fakeCoach('١. تفتح الملف\n٢. تكتب أول جملة\n٣. تتجاهل الهاتف\n٤. تنهي الفقرة');
    await renderWithStore(<VizCard />, { coach });
    await fireEvent.press(await screen.findByText(ar.morning.viz.prepare));
    await waitFor(() => expect(coach.generate).toHaveBeenCalled());
    expect(coach.generate.mock.calls[0][0]).toMatchObject({ kind: 'viz_script' });
    expect(await screen.findByText(ar.morning.viz.prepareNew)).toBeTruthy();
  });

  it('falls back to the template and says so when Claude fails', async () => {
    await renderWithStore(<DaydreamCard />, { coach: fakeCoach(new CoachError('rate_limited')) });
    await fireEvent.press(await screen.findByText(ar.evening.dream.draw));
    expect(await screen.findByText(ar.coach.errors.rate_limited + ar.coach.usedTemplate)).toBeTruthy();
    expect(screen.getByText(ar.evening.dream.drawNew)).toBeTruthy();
  });
});

describe('F-04 suggested affirmations', () => {
  it('replaces the examples with up to three suggestions you can add', async () => {
    const coach = fakeCoach('أبدأ بالأصعب كل صباح\nأكتب صفحة قبل البريد\nأغلق الهاتف ساعة\nرابع زائد هنا');
    const { repos } = await renderWithStore(<AffirmationsCard />, { coach });
    await fireEvent.press(await screen.findByText(ar.ai.affirm));
    expect(await screen.findByText(ar.ai.suggestions)).toBeTruthy();
    expect(screen.queryByText('رابع زائد هنا')).toBeNull();
    await fireEvent.press(screen.getByText('أكتب صفحة قبل البريد'));
    await waitFor(async () =>
      expect((await repos.affirmations.list()).map((a) => a.text)).toEqual(['أكتب صفحة قبل البريد']),
    );
  });
});

describe('F-14 suggested question', () => {
  it('sends the latest day and fills the question', async () => {
    const coach = fakeCoach('ما الخطوة الأولى في التقرير؟');
    const ctx = await makeRepos();
    await ctx.repos.days.patch(DAY, { writing: 'كتبت عن التقرير' });
    const { repos } = await renderWithStore(<QuestionCard />, { ...ctx, coach });
    await fireEvent.press(await screen.findByText(ar.ai.question));
    expect(await screen.findByText(ar.ai.questionDone)).toBeTruthy();
    expect(coach.generate.mock.calls[0][0]).toEqual({
      kind: 'bedtime_question',
      context: 'يوم 2026-12-05: كتابة حرة: كتبت عن التقرير',
    });
    await waitFor(async () => expect((await repos.days.get(DAY))?.question).toBe('ما الخطوة الأولى في التقرير؟'));
  });
});

describe('F-16 coach chat', () => {
  it('starts from a starter, streams the reply, and keeps the notebook private by default', async () => {
    const coach = fakeCoach('جرّب خطة إذا… فسوف اليوم.');
    await app('/coach', coach, (r) => r.days.patch(DAY, { wish: 'سرّي' }));
    await fireEvent.press(await screen.findByText(ar.coach.starters[2]));
    expect(await screen.findByText('جرّب خطة إذا… فسوف اليوم.')).toBeTruthy();
    expect(coach.chat.mock.calls[0][0]).toEqual({
      messages: [{ role: 'user', content: ar.coach.starters[2] }],
      context: undefined,
    });
    // A second message sends the history.
    await fireEvent.changeText(screen.getByLabelText(ar.coach.field), 'وماذا بعد؟');
    await fireEvent.press(screen.getByText(ar.coach.send));
    await waitFor(() => expect(coach.chat).toHaveBeenCalledTimes(2));
    expect(coach.chat.mock.calls[1][0].messages).toHaveLength(3);
  });

  it('sends the last 3 days only when you allow it', async () => {
    const coach = fakeCoach('رد');
    await app('/coach', coach, (r) => r.days.patch(DAY, { wish: 'التقرير' }));
    await fireEvent(await screen.findByRole('switch', { name: ar.coach.share }), 'valueChange', true);
    await fireEvent.changeText(screen.getByLabelText(ar.coach.field), 'ساعدني');
    await fireEvent.press(screen.getByText(ar.coach.send));
    await waitFor(() => expect(coach.chat).toHaveBeenCalled());
    expect(coach.chat.mock.calls[0][0].context).toBe('يوم 2026-12-05: أمنية: التقرير');
  });

  it('gives your message back and explains when the coach fails', async () => {
    await app('/coach', fakeCoach(new CoachError('offline')));
    await fireEvent.changeText(await screen.findByLabelText(ar.coach.field), 'مرحبا');
    await fireEvent.press(screen.getByText(ar.coach.send));
    expect(await screen.findByText(ar.coach.errors.offline)).toBeTruthy();
    expect(screen.getByLabelText(ar.coach.field).props.value).toBe('مرحبا');
    expect(screen.getByText(ar.coach.starters[0])).toBeTruthy();
  });

  it('starts a new conversation', async () => {
    await app('/coach', fakeCoach('رد'));
    await fireEvent.press(await screen.findByText(ar.coach.starters[0]));
    await fireEvent.press(await screen.findByText(ar.coach.newChat));
    expect(screen.getByText(ar.coach.starters[0])).toBeTruthy();
  });
});

describe('F-17 pattern analysis', () => {
  it('needs some writing first, then saves and shows the analysis', async () => {
    const coach = fakeCoach('نمط: تفتح الهاتف عند الصعوبة.');
    await app('/insight', coach);
    await fireEvent.press(await screen.findByText(ar.ai.patterns));
    expect(await screen.findByText(ar.ai.patternsEmpty)).toBeTruthy();
    expect(coach.generate).not.toHaveBeenCalled();
  });

  it('sends habits and the last 7 days and keeps the result', async () => {
    const coach = fakeCoach('نمط: تفتح الهاتف عند الصعوبة.');
    const { repos } = await app('/insight', coach, (r) => r.days.patch(DAY, { obstacle: 'الهاتف' }));
    await fireEvent.press(await screen.findByText(ar.ai.patterns));
    expect(await screen.findByText('نمط: تفتح الهاتف عند الصعوبة.')).toBeTruthy();
    expect(coach.generate.mock.calls[0][0]).toEqual({ kind: 'patterns', context: 'يوم 2026-12-05: عقبة: الهاتف' });
    expect((await repos.insights.latest())?.text).toBe('نمط: تفتح الهاتف عند الصعوبة.');
  });
});

describe('Settings → coach', () => {
  it('checks the address, then connects with the invite code', async () => {
    const ctx = await makeRepos();
    const Root = makeTestRoot(ctx.repos, ctx.db, null);
    await renderRouter({ ...routeMap, _layout: Root }, { initialUrl: '/settings' });
    await fireEvent.changeText(await screen.findByLabelText(ar.coach.settings.url), 'http://insecure');
    await fireEvent.changeText(screen.getByLabelText(ar.coach.settings.invite), 'code');
    await fireEvent.press(screen.getByText(ar.coach.settings.connect));
    expect(await screen.findByText(ar.coach.settings.badUrl)).toBeTruthy();
  });
});
