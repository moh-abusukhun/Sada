import type { VoiceClient } from '../../providers/voice';
import { makeRepos } from '../../test/renderWithStore';
import * as clipFiles from '../clipFiles';
import { clearVoiceCache, getClip } from '../voiceCache';

const files = (clipFiles as unknown as { __files: Map<string, Uint8Array> }).__files;

function client(): VoiceClient & { speak: jest.Mock } {
  return {
    status: jest.fn(),
    clone: jest.fn(),
    remove: jest.fn(),
    speak: jest.fn(async (t: string) => new TextEncoder().encode(t)),
  };
}

describe('voice clip cache', () => {
  it('synthesises a line once, then plays it from the phone (also offline)', async () => {
    const { repos } = await makeRepos();
    const c = client();
    const a = await getClip(repos.audioCache, c, 'tag1', 'أنا هادئ');
    expect(files.has(a)).toBe(true);
    const b = await getClip(repos.audioCache, null, 'tag1', 'أنا هادئ');
    expect(b).toBe(a);
    expect(c.speak).toHaveBeenCalledTimes(1);
    expect(await repos.audioCache.get('tag1:أنا هادئ')).toMatchObject({ path: a, bytes: expect.any(Number) });
  });

  it('a new voice means new clips; a missing file is made again', async () => {
    const { repos } = await makeRepos();
    const c = client();
    await getClip(repos.audioCache, c, 'tag1', 'سطر');
    await getClip(repos.audioCache, c, 'tag2', 'سطر');
    expect(c.speak).toHaveBeenCalledTimes(2);
    files.clear();
    await getClip(repos.audioCache, c, 'tag2', 'سطر');
    expect(c.speak).toHaveBeenCalledTimes(3);
  });

  it('fails offline for a line never heard, and clears everything', async () => {
    const { repos } = await makeRepos();
    await expect(getClip(repos.audioCache, null, 'tag1', 'جديد')).rejects.toThrow('offline');
    await getClip(repos.audioCache, client(), 'tag1', 'سطر');
    await clearVoiceCache(repos.audioCache);
    expect(files.size).toBe(0);
    expect(await repos.audioCache.get('tag1:سطر')).toBeNull();
  });
});
