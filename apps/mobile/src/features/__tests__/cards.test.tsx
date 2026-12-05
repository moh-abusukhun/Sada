import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ar } from '../../copy/ar';
import { beep } from '../../services/beep';
import { makeRepos, renderWithStore } from '../../test/renderWithStore';
import { CaptureCard } from '../day/CaptureCard';
import { EvidenceCard } from '../day/EvidenceCard';
import { HunchCard } from '../day/HunchCard';
import { IncubationCard } from '../day/IncubationCard';
import { NapCard } from '../day/NapCard';
import { DaydreamCard } from '../evening/DaydreamCard';
import { FreewriteCard } from '../evening/FreewriteCard';
import { HarvestCard } from '../evening/HarvestCard';
import { QuestionCard } from '../evening/QuestionCard';
import { SelfTalkCard } from '../evening/SelfTalkCard';
import { AffirmationsCard } from '../morning/AffirmationsCard';
import { PlanCard } from '../morning/PlanCard';
import { VizCard } from '../morning/VizCard';
import { WakeCard } from '../morning/WakeCard';

const DAY = '2026-12-05';

afterEach(() => {
  jest.useRealTimers();
  jest.mocked(beep).mockClear();
});

/** Lets the debounced (900 ms) write reach SQLite. */
async function settle() {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 1000));
  });
}

describe('F-01 جواب الصباح', () => {
  it('shows the empty state, then last night’s question, and saves the wake note', async () => {
    const ctx = await makeRepos();
    const { repos } = ctx;
    await renderWithStore(<WakeCard />, ctx);
    expect(await screen.findByText(ar.morning.wake.noQuestion)).toBeTruthy();

    await repos.days.patch('2026-12-04', { question: 'كيف أبدأ المشروع؟' });
    await screen.unmount();
    await renderWithStore(<WakeCard />, ctx);
    expect(await screen.findByText('كيف أبدأ المشروع؟')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(ar.morning.wake.field), 'حلمت بخريطة');
    await settle();
    expect((await repos.days.get(DAY))?.wake).toBe('حلمت بخريطة');
  });
});

describe('F-02 خطة اليوم', () => {
  it('asks for both halves, then saves the plan as a habit', async () => {
    const { repos } = await renderWithStore(<PlanCard />);
    await screen.findByText(ar.morning.plan.title);
    await fireEvent.press(screen.getByText(ar.morning.plan.save));
    expect(screen.getByText(ar.morning.plan.needBoth)).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText(ar.morning.plan.wish), 'إنهاء التقرير');
    await fireEvent.changeText(screen.getByLabelText(ar.morning.plan.cue), 'فتحت الهاتف');
    await fireEvent.changeText(screen.getByLabelText(ar.morning.plan.action), 'أعيده إلى الدرج');
    await fireEvent.press(screen.getByText(ar.morning.plan.save));
    expect(await screen.findByText(ar.morning.plan.saved)).toBeTruthy();
    expect(await repos.habits.listActive()).toMatchObject([{ cue: 'فتحت الهاتف', action: 'أعيده إلى الدرج' }]);
    expect((await repos.days.get(DAY))?.wish).toBe('إنهاء التقرير');
  });
});

describe('F-03 تخيّل الخطوات', () => {
  it('builds six lines from the plan, plays 9 s per line, and marks the day', async () => {
    const ctx = await makeRepos();
    const { repos } = ctx;
    await repos.days.patch(DAY, { wish: 'التقرير' });
    await renderWithStore(<VizCard />, ctx);
    await fireEvent.press(await screen.findByText(ar.morning.viz.prepare));
    expect(screen.getByText(/«التقرير»/)).toBeTruthy();
    expect(screen.getByText(ar.morning.viz.prepareNew)).toBeTruthy();

    jest.useFakeTimers();
    await fireEvent.press(screen.getByText(ar.common.start));
    expect(screen.getByText(ar.common.stop)).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(6 * 9_000 + 500);
    });
    jest.useRealTimers();
    expect(await screen.findByText(ar.common.doneToday)).toBeTruthy();
    await waitFor(async () => expect((await repos.days.get(DAY))?.vizDone).toBe(true));
  });
});

describe('F-04 توكيدات اليوم', () => {
  it('adds your own and example affirmations, deletes, and offers a repeat session', async () => {
    const { repos } = await renderWithStore(<AffirmationsCard />);
    expect(await screen.findByText(ar.morning.aff.empty)).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(ar.morning.aff.field), 'أكتب صفحة كل صباح');
    await fireEvent.press(screen.getByText(ar.common.add));
    await fireEvent.press(screen.getByText('أعود لتركيزي كلما تشتّت'));
    await waitFor(() => expect(screen.getByText(ar.morning.aff.sessionWhy)).toBeTruthy());
    expect((await repos.affirmations.list()).map((a) => a.text)).toEqual([
      'أكتب صفحة كل صباح',
      'أعود لتركيزي كلما تشتّت',
    ]);
    await fireEvent.press(screen.getByLabelText(`${ar.common.del}: أكتب صفحة كل صباح`));
    await waitFor(async () => expect(await repos.affirmations.list()).toHaveLength(1));
    expect(screen.getByTestId('player-aff')).toBeTruthy();
  });
});

describe('F-05 أدلة اليوم', () => {
  it('offers examples, counts evidence, and deletes after confirmation', async () => {
    const { repos } = await renderWithStore(<EvidenceCard />);
    expect(await screen.findByText(ar.day.evidence.empty)).toBeTruthy();
    const label = ar.day.evidence.habit('شعرت بالتشتت', 'آخذ ثلاثة أنفاس وأعود لمهمة واحدة');
    await fireEvent.press(screen.getByText(label));
    await fireEvent.press(await screen.findByLabelText(`${ar.day.evidence.did}: ${label}`));
    await fireEvent.press(await screen.findByLabelText(`${ar.day.evidence.did}: ${label}`));
    await waitFor(() => expect(screen.getByText(ar.day.evidence.progress(1))).toBeTruthy());
    const [h] = await repos.habits.listActive();
    expect(await repos.evidence.get(h.id, DAY)).toBe(2);

    await fireEvent.press(screen.getByLabelText(`${ar.day.evidence.minusLabel}: ${label}`));
    await waitFor(async () => expect(await repos.evidence.get(h.id, DAY)).toBe(1));

    await fireEvent.press(screen.getByLabelText(`${ar.common.del}: ${label}`));
    await fireEvent.press(screen.getByText(ar.common.undo));
    expect(screen.getByText(label)).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(`${ar.common.del}: ${label}`));
    await fireEvent.press(screen.getByText(ar.common.confirmDelete));
    await waitFor(() => expect(screen.getByText(ar.day.evidence.empty)).toBeTruthy());
  });
});

describe('F-06 اشحن ثم اترك', () => {
  it('walks prep → break → back and keeps the stage in SQLite', async () => {
    const { repos } = await renderWithStore(<IncubationCard />);
    await fireEvent.press(await screen.findByText(ar.day.incub.start));
    expect(screen.getByText(ar.day.incub.needProblem)).toBeTruthy();

    await fireEvent.changeText(screen.getByLabelText(ar.day.incub.problem), 'اسم للمنتج');
    await fireEvent.press(screen.getByText(ar.day.incub.start));
    expect(await screen.findByText('10:00')).toBeTruthy();
    await waitFor(async () => expect((await repos.days.get(DAY))?.incubStage).toBe('prep'));

    await fireEvent.press(screen.getByText(ar.day.incub.leave));
    expect(await screen.findByText(ar.day.incub.breakText)).toBeTruthy();
    await fireEvent.press(screen.getByText(ar.day.incub.back));
    expect(await screen.findByText('اسم للمنتج')).toBeTruthy();
    await waitFor(async () => expect((await repos.days.get(DAY))?.incubStage).toBe('back'));

    await fireEvent.press(screen.getByText(ar.day.incub.newProblem));
    expect(await screen.findByLabelText(ar.day.incub.problem)).toBeTruthy();
  });

  it('restores a running stage after a restart, and shows when it has ended', async () => {
    const ctx = await makeRepos();
    const { repos } = ctx;
    await repos.days.patch(DAY, { incubStage: 'break', incubProblem: 'x', incubStageEndsAt: Date.now() + 3 * 60_000 });
    await renderWithStore(<IncubationCard />, ctx);
    expect(await screen.findByText(/^0[23]:\d\d$/)).toBeTruthy();
    await screen.unmount();
    await repos.days.patch(DAY, { incubStageEndsAt: Date.now() - 1 });
    await renderWithStore(<IncubationCard />, ctx);
    expect(await screen.findByText(ar.day.incub.breakOver)).toBeTruthy();
    expect(beep).not.toHaveBeenCalled();
  });
});

describe('F-07 غفوة الإبداع', () => {
  it('runs a nap timer, beeps at the end and asks what surfaced', async () => {
    const { repos } = await renderWithStore(<NapCard />);
    await fireEvent.press(await screen.findByRole('radio', { name: ar.common.minutes(3) }));
    jest.useFakeTimers({ now: Date.now() });
    await fireEvent.press(screen.getByText(ar.day.nap.start));
    expect(screen.getByText('03:00')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(3 * 60_000 + 600);
    });
    jest.useRealTimers();
    expect(await screen.findByText(ar.day.nap.over)).toBeTruthy();
    expect(beep).toHaveBeenCalledTimes(1);
    await fireEvent.changeText(screen.getByLabelText(ar.day.nap.note), 'مفتاح وباب');
    await settle();
    expect(await repos.days.get(DAY)).toMatchObject({ napNote: 'مفتاح وباب', napEndsAt: null });
  });

  it('can be cancelled', async () => {
    await renderWithStore(<NapCard />);
    await fireEvent.press(await screen.findByText(ar.day.nap.start));
    expect(screen.getByText('05:00')).toBeTruthy();
    await fireEvent.press(screen.getByText(ar.common.cancel));
    expect(await screen.findByText(ar.day.nap.start)).toBeTruthy();
  });
});

describe('F-08 سجل الحدس', () => {
  it('logs a hunch at 70 % by default and resolves it', async () => {
    const { repos } = await renderWithStore(<HunchCard />);
    expect(await screen.findByText(ar.day.hunch.confidence(70))).toBeTruthy();
    await fireEvent(screen.getByTestId('slider'), 'onValueChange', 90);
    expect(screen.getByText(ar.day.hunch.confidence(90))).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(ar.day.hunch.field), 'سيتأجل الاجتماع');
    await fireEvent.press(screen.getByText(ar.day.hunch.log));
    expect(await screen.findByText('سيتأجل الاجتماع')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText(`${ar.day.hunch.hit}: سيتأجل الاجتماع`));
    await waitFor(() => expect(screen.queryByText('سيتأجل الاجتماع')).toBeNull());
    expect((await repos.hunches.listAll())[0]).toMatchObject({ confidence: 90, result: 'hit' });
  });
});

describe('F-09 التقاط سريع', () => {
  it('captures a thought into today’s list', async () => {
    const { repos } = await renderWithStore(<CaptureCard />);
    await fireEvent.changeText(await screen.findByLabelText(ar.day.capture.field), 'فكرة للعرض');
    await fireEvent.press(screen.getByText(ar.day.capture.add));
    expect(await screen.findByText('فكرة للعرض')).toBeTruthy();
    expect(await repos.captures.listForDate(DAY)).toHaveLength(1);
  });
});

describe('F-10 كتابة حرة', () => {
  it('counts words and ends the timer with the prototype message', async () => {
    const { repos } = await renderWithStore(<FreewriteCard />);
    await fireEvent.changeText(await screen.findByLabelText(ar.evening.freewrite.field), 'كتبت عن يومي الطويل');
    expect(screen.getByText(ar.evening.freewrite.words(4))).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: ar.common.minutes(5) }));
    jest.useFakeTimers({ now: Date.now() });
    await fireEvent.press(screen.getByText(ar.evening.freewrite.start));
    expect(screen.getByText('05:00')).toBeTruthy();
    await act(async () => {
      jest.advanceTimersByTime(5 * 60_000 + 600);
    });
    jest.useRealTimers();
    expect(await screen.findByText(ar.evening.freewrite.over)).toBeTruthy();
    await settle();
    expect((await repos.days.get(DAY))?.writing).toBe('كتبت عن يومي الطويل');
  });
});

describe('F-11 حلم اليقظة', () => {
  it('draws a scene from the dream', async () => {
    await renderWithStore(<DaydreamCard />);
    await fireEvent.changeText(await screen.findByLabelText(ar.evening.dream.field), 'أعرض مشروعي بثقة');
    await fireEvent.press(screen.getByText(ar.evening.dream.draw));
    expect(screen.getByText(/«أعرض مشروعي بثقة»/)).toBeTruthy();
    expect(screen.getByTestId('player-dream')).toBeTruthy();
  });
});

describe('F-12 كلمة لنفسك بالاسم', () => {
  it('addresses you by the name you set', async () => {
    const { repos } = await renderWithStore(<SelfTalkCard />);
    expect(await screen.findByLabelText('يا …،')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText(ar.evening.selfTalk.name), 'محمد');
    expect(screen.getByLabelText('يا محمد،')).toBeTruthy();
    await fireEvent.changeText(screen.getByLabelText('يا محمد،'), 'أحسنت اليوم.');
    await settle();
    expect(await repos.settings.get('name')).toBe('محمد');
    expect((await repos.days.get(DAY))?.selfTalk).toBe('أحسنت اليوم.');
  });
});

describe('F-13 حصاد اليوم', () => {
  it('summarises the day', async () => {
    const ctx = await makeRepos();
    const { repos } = ctx;
    await repos.days.patch(DAY, { wish: 'التقرير', incubBack: 'ترتيب جديد' });
    const h = await repos.habits.create({ cue: 'a', action: 'b', createdDate: DAY });
    await repos.evidence.add(h.id, DAY, 3);
    await repos.captures.add(DAY, 'x');
    await renderWithStore(<HarvestCard />, ctx);
    expect(await screen.findByText('أمنية اليوم: التقرير')).toBeTruthy();
    expect(screen.getByText('الأدلة المسجلة: 3')).toBeTruthy();
    expect(screen.getByText('الالتقاطات: 1')).toBeTruthy();
    expect(screen.getByText('ما ظهر بعد الترك: ترتيب جديد')).toBeTruthy();
  });
});

describe('F-14 سؤال قبل النوم', () => {
  it('saves tonight’s question', async () => {
    const { repos } = await renderWithStore(<QuestionCard />);
    await fireEvent.changeText(await screen.findByLabelText(ar.evening.question.field), 'ما الخطوة الأولى؟');
    await settle();
    expect((await repos.days.get(DAY))?.question).toBe('ما الخطوة الأولى؟');
  });
});
