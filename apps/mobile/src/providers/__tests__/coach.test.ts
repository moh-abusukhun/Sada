import { parseSse, sseError, sseText, SSE_DONE } from '@sada/shared';
import { CoachError, httpCoach, registerDevice } from '../coach';

const json = (status: number, body: unknown) =>
  ({ ok: status < 400, status, json: async () => body, body: null }) as unknown as Response;

/** A response whose body arrives in the given chunks. */
function streamed(chunks: string[]) {
  const enc = new TextEncoder();
  let i = 0;
  return {
    ok: true,
    status: 200,
    json: async () => null,
    body: {
      getReader: () => ({
        read: async () =>
          i < chunks.length ? { value: enc.encode(chunks[i++]), done: false } : { value: undefined, done: true },
      }),
    },
  } as unknown as Response;
}

describe('SSE parsing (shared with the proxy)', () => {
  it('splits complete events and keeps the unfinished rest', () => {
    const all = sseText('مرحبا ') + sseText('بك') + SSE_DONE;
    const cut = all.length - 5;
    const a = parseSse(all.slice(0, cut));
    const b = parseSse(a.rest + all.slice(cut));
    expect([...a.events, ...b.events]).toEqual([
      { type: 'text', text: 'مرحبا ' },
      { type: 'text', text: 'بك' },
      { type: 'done' },
    ]);
    expect(parseSse(sseError('rate_limited')).events).toEqual([{ type: 'error', error: 'rate_limited' }]);
    expect(parseSse('data: {oops\n\n').events).toEqual([]);
  });
});

describe('HTTP coach client', () => {
  it('registers with the invite code', async () => {
    const f = jest.fn(async (_url: string, _init: RequestInit) => json(200, { token: 'tok' }));
    expect(await registerDevice('https://p.test', 'code', f)).toBe('tok');
    expect(f).toHaveBeenCalledWith(
      'https://p.test/v1/device',
      expect.objectContaining({ method: 'POST', body: '{"invite":"code"}' }),
    );
    await expect(
      registerDevice('https://p.test', 'x', async () => json(401, { error: 'unauthorized' })),
    ).rejects.toMatchObject({ code: 'unauthorized' });
  });

  it('generates with the token and maps failures', async () => {
    const f = jest.fn(async (_url: string, _init: RequestInit) => json(200, { text: ' نص ' }));
    const coach = httpCoach('https://p.test', 'tok', f);
    expect(await coach.generate({ kind: 'daydream', wish: 'بحر' })).toBe('نص');
    expect(f.mock.calls[0][1]).toMatchObject({ headers: { authorization: 'Bearer tok' } });
    const fail = (r: () => Promise<Response>) => httpCoach('https://p.test', 't', r).generate({ kind: 'daydream' });
    await expect(fail(async () => json(429, { error: 'rate_limited' }))).rejects.toMatchObject({
      code: 'rate_limited',
    });
    await expect(fail(async () => json(500, 'html'))).rejects.toMatchObject({ code: 'upstream' });
    await expect(
      fail(async () => {
        throw new TypeError('Network request failed');
      }),
    ).rejects.toMatchObject({ code: 'offline' });
  });

  it('refuses to send an invalid request', async () => {
    const f = jest.fn();
    await expect(httpCoach('https://p.test', 't', f).generate({ kind: 'ifthen', wish: '' })).rejects.toThrow();
    expect(f).not.toHaveBeenCalled();
  });

  it('streams a chat reply across chunk boundaries', async () => {
    const body = sseText('جرّب ') + sseText('خطوة واحدة') + SSE_DONE;
    const f = jest.fn(async () => streamed([body.slice(0, 7), body.slice(7, 30), body.slice(30)]));
    const seen: string[] = [];
    const out = await httpCoach('https://p.test', 't', f).chat(
      { messages: [{ role: 'user', content: 'مرحبا' }] },
      (s) => seen.push(s),
    );
    expect(out).toBe('جرّب خطوة واحدة');
    expect(seen.at(-1)).toBe('جرّب خطوة واحدة');
  });

  it('turns an error event into a CoachError', async () => {
    const f = async () => streamed([sseText('نص') + sseError('refused')]);
    const p = httpCoach('https://p.test', 't', f).chat({ messages: [{ role: 'user', content: 'x' }] }, () => undefined);
    await expect(p).rejects.toBeInstanceOf(CoachError);
    await expect(p).rejects.toMatchObject({ code: 'refused' });
  });
});
