import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { AccessibilityInfo, AppState, StyleSheet, type AppStateStatus } from 'react-native';
import { ar } from '../copy/ar';
import { STATIC_OPACITY } from '../domain/hidden';
import { MINUTE } from '../domain/timer';
import { HIDDEN_VISUAL_COUNTER, HiddenOverlay, useHidden } from '../features/hidden/HiddenMessages';
import { AffirmationsCard } from '../features/morning/AffirmationsCard';
import { SoundPanel } from '../features/sound/SoundPanel';
import * as soundPlayer from '../services/soundPlayer';
import { makeRepos, renderWithStore } from '../test/renderWithStore';
import { T } from '../ui/Text';

interface FakeLoop {
  name: string;
  volume: number;
  stopped: boolean;
}
const loops = (soundPlayer as unknown as { __loops: FakeLoop[] }).__loops;
const playing = () => loops.filter((l) => !l.stopped);

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 5, 9, 0), advanceTimers: true }));
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function openPanel() {
  const r = await renderWithStore(<SoundPanel />);
  await fireEvent.press(await screen.findByRole('button', { name: `${ar.sound.title}: ${ar.sound.chip.off}` }));
  return r;
}

describe('F-19 session sound', () => {
  it('plays brown noise at the capped gain and stops by itself after 20 minutes', async () => {
    await openPanel();
    expect(screen.getByText(ar.sound.why)).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: ar.sound.types.noise }));
    await waitFor(() => expect(playing()).toHaveLength(1));
    expect(playing()[0]).toMatchObject({ name: 'noise', volume: 0.1 });
    expect(screen.getByText(ar.sound.endsIn('20:00'))).toBeTruthy();

    await act(async () => jest.advanceTimersByTime(20 * MINUTE - 1_000));
    expect(playing()).toHaveLength(1);
    await act(async () => jest.advanceTimersByTime(2_000));
    expect(playing()).toHaveLength(0);
    expect(screen.getByRole('button', { name: `${ar.sound.title}: ${ar.sound.chip.off}` })).toBeTruthy();
  });

  it('asks for headphones before binaural beats, then follows beat, carrier, volume and timer', async () => {
    const { repos } = await openPanel();
    await fireEvent.press(screen.getByRole('radio', { name: ar.sound.types.beat }));
    expect(screen.getByText(ar.sound.headphones)).toBeTruthy();
    expect(loops).toHaveLength(0);

    await fireEvent.press(screen.getByText(ar.sound.headphonesOk));
    await waitFor(() => expect(playing()).toHaveLength(1));
    expect(playing()[0]).toMatchObject({ name: 'beat-6-200', volume: 0.05 });
    expect(screen.queryByText(ar.sound.headphones)).toBeNull();

    await fireEvent.press(screen.getByRole('radio', { name: ar.sound.carriers[432] }));
    await fireEvent.press(screen.getByRole('radio', { name: ar.sound.beats[10] }));
    await waitFor(() => expect(playing()[0]?.name).toBe('beat-10-432'));
    expect(playing()).toHaveLength(1);

    // Even at 100 % the beat never passes 0.10 of full scale.
    await fireEvent(screen.getByLabelText(ar.sound.volume), 'valueChange', 100);
    await waitFor(() => expect(playing()[0]?.volume).toBeCloseTo(0.1));

    await fireEvent.press(screen.getByRole('radio', { name: '10' }));
    await waitFor(async () =>
      expect(await repos.settings.get('sound')).toEqual({
        type: 'off',
        beat: 10,
        carrier: 432,
        volume: 100,
        sleepOffMin: 10,
      }),
    );
    await act(async () => jest.advanceTimersByTime(10 * MINUTE + 1_000));
    expect(playing()).toHaveLength(0);

    // Headphones were confirmed once; the next start needs no second notice.
    await fireEvent.press(screen.getByRole('radio', { name: ar.sound.types.beat }));
    await waitFor(() => expect(playing()).toHaveLength(1));
  });

  it('stops when the app leaves the screen, and never restarts by itself', async () => {
    const handlers = new Set<(s: AppStateStatus) => void>();
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_, fn) => {
      const h = fn as (s: AppStateStatus) => void;
      handlers.add(h);
      return { remove: () => handlers.delete(h) } as never;
    });
    await openPanel();
    await fireEvent.press(screen.getByRole('radio', { name: ar.sound.types.noise }));
    await waitFor(() => expect(playing()).toHaveLength(1));
    await act(async () => handlers.forEach((fn) => fn('background')));
    expect(playing()).toHaveLength(0);
    expect(screen.getByText(ar.sound.stoppedAway)).toBeTruthy();
    await act(async () => handlers.forEach((fn) => fn('active')));
    expect(playing()).toHaveLength(0);
  });
});

function Probe({ items }: { items: string[] }) {
  const { sessionCount } = useHidden();
  return (
    <>
      <T>{`n=${sessionCount}`}</T>
      <HiddenOverlay items={items} />
    </>
  );
}

function overlayOpacity(): number | null {
  const el = screen.queryByTestId('hidden-message', { includeHiddenElements: true });
  if (!el) return null;
  const text = el.children[0] as unknown as { props: { style: unknown } };
  return (StyleSheet.flatten(text.props.style as never) as { opacity: number }).opacity;
}

describe('F-21 visual hidden messages', () => {
  it('flashes your own affirmation, never closer than 15 s, and counts it', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
    const ctx = await makeRepos();
    await ctx.repos.settings.set('hidden_visual', true);
    const { repos, dayKey } = await renderWithStore(<Probe items={['أنا هادئ']} />, ctx);

    expect(await screen.findByText('n=1')).toBeTruthy();
    const el = screen.getByTestId('hidden-message', { includeHiddenElements: true });
    expect(el.props.accessibilityElementsHidden).toBe(true);
    expect(el.props.pointerEvents).toBe('none');
    expect(screen.getByText('أنا هادئ', { includeHiddenElements: true })).toBeTruthy();
    // Three frames later it is gone.
    await act(async () => jest.advanceTimersByTime(100));
    expect(overlayOpacity()).toBe(0);

    await act(async () => jest.advanceTimersByTime(14_000));
    expect(screen.getByText('n=1')).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(1_000));
    expect(screen.getByText('n=2')).toBeTruthy();
    await waitFor(async () => expect(await repos.counters.get(HIDDEN_VISUAL_COUNTER, dayKey)).toBe(2));
  });

  it('waits up to 35 s between messages', async () => {
    jest.spyOn(Math, 'random').mockReturnValue(0.99);
    const ctx = await makeRepos();
    await ctx.repos.settings.set('hidden_visual', true);
    await renderWithStore(<Probe items={['أ', 'ب']} />, ctx);
    expect(await screen.findByText('n=1')).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(34_000));
    expect(screen.getByText('n=1')).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(1_000));
    expect(screen.getByText('n=2')).toBeTruthy();
  });

  it('shows faint static text with reduced motion', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const ctx = await makeRepos();
    await ctx.repos.settings.set('hidden_visual', true);
    await renderWithStore(<Probe items={['أنا هادئ']} />, ctx);
    await waitFor(() => expect(overlayOpacity()).toBe(STATIC_OPACITY));
    await act(async () => jest.advanceTimersByTime(1_000));
    expect(overlayOpacity()).toBe(STATIC_OPACITY);
  });

  it('shows nothing while off', async () => {
    await renderWithStore(<Probe items={['أنا هادئ']} />);
    await act(async () => jest.advanceTimersByTime(40_000));
    expect(screen.getByText('n=0')).toBeTruthy();
    expect(overlayOpacity()).toBeNull();
  });

  it('shows nothing without affirmations', async () => {
    const ctx = await makeRepos();
    await ctx.repos.settings.set('hidden_visual', true);
    await renderWithStore(<Probe items={[]} />, ctx);
    await act(async () => jest.advanceTimersByTime(40_000));
    expect(screen.getByText('n=0')).toBeTruthy();
  });

  it('is switched on from the affirmations card, with the honest label and counter', async () => {
    const { repos } = await renderWithStore(<AffirmationsCard />);
    await fireEvent(await screen.findByRole('switch', { name: ar.hidden.toggle }), 'valueChange', true);
    await waitFor(async () => expect(await repos.settings.get('hidden_visual')).toBe(true));
    expect(screen.getByText(new RegExp(ar.hidden.experiment))).toBeTruthy();
    expect(screen.getByText(new RegExp(`${ar.hidden.countBefore}0${ar.hidden.countAfter}`))).toBeTruthy();
  });
});
