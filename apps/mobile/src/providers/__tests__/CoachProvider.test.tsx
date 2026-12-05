import { act, renderHook, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import type { ReactNode } from 'react';
import { RepositoriesValueProvider } from '../../db/RepositoriesProvider';
import { makeRepos } from '../../test/renderWithStore';
import { registerDevice } from '../coach';
import { CoachProvider, normaliseUrl, useCoach } from '../CoachProvider';

jest.mock('../coach', () => ({
  ...jest.requireActual('../coach'),
  registerDevice: jest.fn(async () => 'device-token'),
}));

describe('CoachProvider', () => {
  it('accepts only https addresses', () => {
    expect(normaliseUrl(' https://sada.example.workers.dev/ ')).toBe('https://sada.example.workers.dev');
    expect(normaliseUrl('http://sada.example')).toBeNull();
    expect(normaliseUrl('sada.example')).toBeNull();
  });

  it('connects: token in SecureStore, address in settings; disconnect forgets the token', async () => {
    const { repos, db } = await makeRepos();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <RepositoriesValueProvider repos={repos} db={db}>
        <CoachProvider>{children}</CoachProvider>
      </RepositoriesValueProvider>
    );
    const { result } = await renderHook(() => useCoach(), { wrapper });
    await waitFor(() => expect(result.current.status).toBe('unset'));
    await act(() => result.current.connect('https://p.test/', ' code '));
    expect(registerDevice).toHaveBeenCalledWith('https://p.test', 'code');
    expect(result.current.status).toBe('ready');
    expect(result.current.client).not.toBeNull();
    expect(await SecureStore.getItemAsync('sada.deviceToken')).toBe('device-token');
    expect(await repos.settings.get('coach_url')).toBe('https://p.test');
    await act(() => result.current.disconnect());
    expect(result.current.status).toBe('unset');
    expect(await SecureStore.getItemAsync('sada.deviceToken')).toBeNull();
  });
});
