import type { VoiceStatus } from '@sada/shared';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';
import TabsLayout from '../../app/(tabs)/_layout';
import CoachScreen from '../../app/(tabs)/coach';
import TodayScreen from '../../app/(tabs)/index';
import InsightScreen from '../../app/(tabs)/insight';
import JournalScreen from '../../app/(tabs)/journal';
import SettingsScreen from '../../app/settings/index';
import VoiceSetupScreen from '../../app/settings/voice';
import { ar } from '../copy/ar';
import { hiddenAudioGain } from '../domain/hidden';
import { soundGain } from '../domain/sound';
import { HIDDEN_AUDIO_COUNTER } from '../features/hidden/HiddenMessages';
import { AffirmationsCard } from '../features/morning/AffirmationsCard';
import { VOICE_LINE_GAP_MS } from '../features/today/Player';
import { CoachError } from '../providers/coach';
import type { VoiceClient } from '../providers/voice';
import type { Repositories } from '../repositories';
import * as clipFiles from '../services/clipFiles';
import * as clipPlayer from '../services/clipPlayer';
import * as recordings from '../services/recordings';
import { makeRepos, renderWithStore } from '../test/renderWithStore';
import { makeTestRoot } from '../test/TestRoot';

jest.mock('../services/recordings', () => ({
  pickRecordings: jest.fn(async () => []),
  recordingSize: jest.fn(() => 1000),
  recordingBlob: jest.fn((r: { name: string }) => ({ name: r.name })),
  discardRecording: jest.fn(),
  useVoiceRecorder: () => ({ recording: false, durationMs: 0, start: jest.fn(async () => true), stop: jest.fn() }),
}));

interface Played {
  uri: string;
  volume: number;
  stopped: boolean;
}
const played = (clipPlayer as unknown as { __played: Played[] }).__played;
const files = (clipFiles as unknown as { __files: Map<string, Uint8Array> }).__files;

const NONE: VoiceStatus = { status: 'none', provider: null, tag: null };
const READY: VoiceStatus = { status: 'ready', provider: 'elevenlabs', tag: 'tag1' };

function fakeVoice(initial: VoiceStatus | 'off' = NONE) {
  let st = initial;
  return {
    status: jest.fn(async () => {
      if (st === 'off') throw new CoachError('voice_off');
      return st;
    }),
    clone: jest.fn(async (_files: Blob[], _consent: true) => {
      st = READY;
      return READY;
    }),
    speak: jest.fn(async (t: string) => new TextEncoder().encode(t)),
    remove: jest.fn(async () => {
      st = NONE;
      return NONE;
    }),
  } satisfies VoiceClient;
}

const routeMap = {
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': TodayScreen,
  '(tabs)/journal': JournalScreen,
  '(tabs)/coach': CoachScreen,
  '(tabs)/insight': InsightScreen,
  'settings/index': SettingsScreen,
  'settings/voice': VoiceSetupScreen,
};

async function app(url: string, voice: VoiceClient | null, seed?: (r: Repositories) => Promise<unknown>) {
  const ctx = await makeRepos();
  if (seed) await seed(ctx.repos);
  const r = await renderRouter({ ...routeMap, _layout: makeTestRoot(ctx.repos, ctx.db, null, voice) }, { initialUrl: url });
  return { ...ctx, router: r };
}

beforeEach(() => jest.useFakeTimers({ now: new Date(2026, 11, 5, 9, 0), advanceTimers: true }));
afterEach(() => {
  jest.useRealTimers();
  jest.clearAllMocks();
});

describe('F-20 Settings → صوتك', () => {
  it('explains what is missing when the coach or the provider is not set up', async () => {
    await app('/settings', null);
    expect(await screen.findByText(ar.voice.unset)).toBeTruthy();
    screen.unmount();
    await app('/settings', fakeVoice('off'));
    expect(await screen.findByText(ar.voice.off)).toBeTruthy();
  });

  it('opens the set-up screen when there is no voice yet', async () => {
    const r = await app('/settings', fakeVoice());
    await fireEvent.press(await screen.findByText(ar.voice.create));
    expect(await screen.findByText(ar.voice.onboarding.intro)).toBeTruthy();
    expect(r.router.getPathname()).toBe('/settings/voice');
  });

  it('plays a test line, and deletes the voice only after a second confirmation', async () => {
    const v = fakeVoice(READY);
    const { repos } = await app('/settings', v);
    expect(await screen.findByText(ar.voice.ready('ElevenLabs'))).toBeTruthy();
    await fireEvent.press(screen.getByText(ar.voice.test));
    await waitFor(() => expect(played).toHaveLength(1));
    expect(v.speak).toHaveBeenCalledWith(ar.voice.testLine);
    expect(files.size).toBe(1);
    expect(await repos.settings.get('voice_id')).toBe('tag1');

    await fireEvent.press(screen.getByText(ar.voice.delete));
    expect(screen.getByText(ar.voice.deleteWhy)).toBeTruthy();
    expect(v.remove).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByText(ar.voice.deleteConfirm));
    expect(await screen.findByText(ar.voice.deleted)).toBeTruthy();
    expect(v.remove).toHaveBeenCalledTimes(1);
    expect(files.size).toBe(0);
    expect(await repos.settings.get('voice_id')).toBeNull();
    expect(screen.getByText(ar.voice.none)).toBeTruthy();
  });

  it('keeps a known voice usable offline from saved clips', async () => {
    const v = fakeVoice(READY);
    v.status.mockRejectedValue(new CoachError('offline'));
    await app('/settings', v, (r) => r.settings.set('voice_id', 'tag1'));
    expect(await screen.findByText(ar.voice.offlineReady)).toBeTruthy();
    expect(screen.queryByText(ar.voice.delete)).toBeNull();
  });
});

describe('F-20 voice set-up', () => {
  const c = ar.voice.onboarding;
  const rec = (n: number) => Array.from({ length: n }, (_, i) => ({ uri: `file:///r${i}.m4a`, name: `r${i}.m4a`, size: 1000 }));

  it('cannot clone without your consent, then clones, discards the recordings and offers a test line', async () => {
    jest.mocked(recordings.pickRecordings).mockResolvedValueOnce(rec(2));
    const v = fakeVoice();
    await app('/settings/voice', v);
    const create = () => screen.getByRole('button', { name: ar.voice.create });
    expect(await screen.findByText(c.count(0))).toBeTruthy();
    expect(create()).toBeDisabled();

    await fireEvent.press(screen.getByText(c.import));
    expect(await screen.findByText('r1.m4a')).toBeTruthy();
    expect(create()).toBeDisabled();
    await fireEvent(screen.getByRole('switch', { name: c.consent }), 'valueChange', true);
    expect(create()).toBeEnabled();

    await fireEvent.press(create());
    expect(await screen.findByText(c.made)).toBeTruthy();
    expect(v.clone).toHaveBeenCalledWith([{ name: 'r0.m4a' }, { name: 'r1.m4a' }], true);
    expect(recordings.discardRecording).toHaveBeenCalledWith('file:///r0.m4a');
    expect(recordings.discardRecording).toHaveBeenCalledWith('file:///r1.m4a');

    await fireEvent.press(screen.getByText(ar.voice.test));
    await waitFor(() => expect(played).toHaveLength(1));
  });

  it('refuses more than five recordings and discards the extra ones', async () => {
    jest.mocked(recordings.pickRecordings).mockResolvedValueOnce(rec(6));
    await app('/settings/voice', fakeVoice());
    await fireEvent.press(await screen.findByText(c.import));
    expect(await screen.findByText(c.tooMany)).toBeTruthy();
    expect(screen.getByText(c.count(0))).toBeTruthy();
    expect(recordings.discardRecording).toHaveBeenCalledTimes(6);
  });

  it('shows the error and keeps the recordings when cloning fails', async () => {
    jest.mocked(recordings.pickRecordings).mockResolvedValueOnce(rec(1));
    const v = fakeVoice();
    v.clone.mockRejectedValueOnce(new CoachError('upstream'));
    await app('/settings/voice', v);
    await fireEvent.press(await screen.findByText(c.import));
    await fireEvent(await screen.findByRole('switch', { name: c.consent }), 'valueChange', true);
    await fireEvent.press(screen.getByRole('button', { name: ar.voice.create }));
    expect(await screen.findByText(ar.coach.errors.upstream)).toBeTruthy();
    expect(screen.getByText('r0.m4a')).toBeTruthy();
    expect(recordings.discardRecording).not.toHaveBeenCalled();
  });
});

describe('استمع: sessions in your voice', () => {
  async function affirmations(v: VoiceClient) {
    const ctx = await makeRepos();
    await ctx.repos.affirmations.add('أنا هادئ');
    await ctx.repos.affirmations.add('أنا أبدأ');
    return renderWithStore(<AffirmationsCard />, { ...ctx, voice: v });
  }

  it('reads each line in your voice, then marks the session done; the second time comes from the phone', async () => {
    const v = fakeVoice(READY);
    const { repos, dayKey } = await affirmations(v);
    await fireEvent.press(await screen.findByText(ar.voice.listen));
    await waitFor(() => expect(played).toHaveLength(1));
    expect(played[0].uri).toContain(encodeURIComponent('tag1:أنا هادئ'));
    await act(async () => jest.advanceTimersByTime(1_000 + VOICE_LINE_GAP_MS + 10));
    await waitFor(() => expect(played).toHaveLength(2));
    expect(played[1].uri).toContain(encodeURIComponent('tag1:أنا أبدأ'));
    await act(async () => jest.advanceTimersByTime(1_100));
    expect(await screen.findByText(ar.morning.aff.done)).toBeTruthy();
    expect((await repos.days.get(dayKey))?.affDone).toBe(true);
    expect(v.speak).toHaveBeenCalledTimes(2);

    await fireEvent.press(screen.getByText(ar.voice.listen));
    await waitFor(() => expect(played).toHaveLength(3));
    expect(v.speak).toHaveBeenCalledTimes(2);
  });

  it('stops the voice with إيقاف, and says so when a line cannot be made', async () => {
    const v = fakeVoice(READY);
    await affirmations(v);
    await fireEvent.press(await screen.findByText(ar.voice.listen));
    await waitFor(() => expect(played).toHaveLength(1));
    await fireEvent.press(screen.getByText(ar.common.stop));
    expect(played[0].stopped).toBe(true);
    await act(async () => jest.advanceTimersByTime(5_000));
    expect(played).toHaveLength(1);

    v.speak.mockRejectedValue(new CoachError('offline'));
    files.clear();
    await fireEvent.press(screen.getByText(ar.voice.listen));
    expect(await screen.findByText(ar.voice.listenFailed)).toBeTruthy();
  });

  it('has no استمع button and no audio switch without a voice', async () => {
    await affirmations(fakeVoice(NONE));
    await screen.findByText(ar.common.start);
    expect(screen.queryByText(ar.voice.listen)).toBeNull();
    expect(screen.queryByRole('switch', { name: ar.hidden.audioToggle })).toBeNull();
  });
});

describe('F-22 audio hidden messages', () => {
  it('play your affirmations far below the brown noise, only while it plays, and count them', async () => {
    const v = fakeVoice(READY);
    const { repos } = await app('/', v, async (r) => {
      await r.affirmations.add('أنا هادئ');
      await r.settings.set('hidden_audio', true);
    });
    await fireEvent.press(await screen.findByRole('button', { name: `${ar.sound.title}: ${ar.sound.chip.off}` }));
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(played).toHaveLength(0);

    await fireEvent.press(screen.getByRole('radio', { name: ar.sound.types.noise }));
    await waitFor(() => expect(played).toHaveLength(1));
    expect(played[0].volume).toBeCloseTo(hiddenAudioGain(soundGain('noise', 50)));
    expect(played[0].volume).toBeLessThan(0.004);
    await act(async () => jest.advanceTimersByTime(1_000));
    await waitFor(async () => expect(await repos.counters.get(HIDDEN_AUDIO_COUNTER, '2026-12-05')).toBe(1));
    await act(async () => jest.advanceTimersByTime(2_100));
    await waitFor(() => expect(played).toHaveLength(2));

    await fireEvent.press(screen.getByRole('radio', { name: ar.sound.types.off }));
    expect(played[1].stopped).toBe(true);
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(played).toHaveLength(2);
  });
});

describe('F-23 delete everything, with your voice', () => {
  it('can also delete the cloned voice at the provider', async () => {
    const v = fakeVoice(READY);
    await app('/settings', v, (r) => r.settings.set('name', 'محمد'));
    await screen.findByText(ar.voice.ready('ElevenLabs'));
    await fireEvent.press(screen.getByText(ar.data.deleteTitle));
    await fireEvent.changeText(screen.getByLabelText(ar.data.deleteConfirm), ar.data.deleteWord);
    await fireEvent(screen.getByRole('switch', { name: ar.data.deleteVoiceToo }), 'valueChange', true);
    await fireEvent.press(screen.getByRole('button', { name: ar.data.deleteNow }));
    expect(await screen.findByText(ar.data.deleted)).toBeTruthy();
    expect(v.remove).toHaveBeenCalledTimes(1);
  });
});
