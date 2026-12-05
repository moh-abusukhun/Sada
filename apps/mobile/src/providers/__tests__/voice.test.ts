import { httpVoice } from '../voice';

const json = (status: number, body: unknown) =>
  ({ ok: status < 400, status, json: async () => body }) as unknown as Response;
const ready = { status: 'ready', provider: 'elevenlabs', tag: 'tag1' };

describe('HTTP voice client', () => {
  it('reads the status with the device token', async () => {
    const f = jest.fn(async (_u: string, _i: RequestInit) => json(200, ready));
    expect(await httpVoice('https://p.test', 'tok', f).status()).toEqual(ready);
    expect(f.mock.calls[0][0]).toBe('https://p.test/v1/voice');
    expect(f.mock.calls[0][1]).toMatchObject({ headers: { authorization: 'Bearer tok' } });
  });

  it('sends recordings with the consent flag', async () => {
    const f = jest.fn(async (_u: string, _i: RequestInit) => json(200, ready));
    const blob = new Blob(['x'], { type: 'audio/mp4' });
    await httpVoice('https://p.test', 'tok', f).clone([blob, blob], true);
    const init = f.mock.calls[0][1];
    expect(init.method).toBe('POST');
    const form = init.body as FormData;
    expect(form.get('consent')).toBe('true');
    expect(form.getAll('files')).toHaveLength(2);
  });

  it('returns the audio bytes and rejects an empty answer', async () => {
    const bytes = new Uint8Array([1, 2, 3]);
    const ok = async () => ({ ok: true, status: 200, arrayBuffer: async () => bytes.buffer }) as unknown as Response;
    expect(Array.from(await httpVoice('https://p.test', 't', ok).speak('سطر'))).toEqual([1, 2, 3]);
    const empty = async () => ({ ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(0) }) as unknown as Response;
    await expect(httpVoice('https://p.test', 't', empty).speak('سطر')).rejects.toMatchObject({ code: 'upstream' });
    await expect(httpVoice('https://p.test', 't', ok).speak('x'.repeat(501))).rejects.toThrow();
  });

  it('maps failures to codes', async () => {
    const v = (r: () => Promise<Response>) => httpVoice('https://p.test', 't', r);
    await expect(v(async () => json(404, { error: 'no_voice' })).speak('سطر')).rejects.toMatchObject({ code: 'no_voice' });
    await expect(v(async () => json(503, { error: 'voice_off' })).status()).rejects.toMatchObject({ code: 'voice_off' });
    await expect(v(async () => json(413, null)).clone([], true)).rejects.toMatchObject({ code: 'too_large' });
    await expect(
      v(async () => {
        throw new TypeError('Network request failed');
      }).status(),
    ).rejects.toMatchObject({ code: 'offline' });
    await expect(v(async () => json(200, { nope: 1 })).remove()).rejects.toMatchObject({ code: 'upstream' });
  });
});
