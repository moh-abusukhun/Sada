import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { useRepositories } from '../../db/RepositoriesProvider';
import { authenticate, canLock } from '../../services/biometric';
import { Button } from '../../ui/Button';
import { StatusMsg } from '../../ui/bits';
import { EchoMark } from '../../ui/EchoMark';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';

/** ⚠️ Guess (ARCHITECTURE §10): lock again after a minute in the background. */
export const RELOCK_AFTER_MS = 60_000;

interface AppLockValue {
  enabled: boolean;
  /** Turns the lock on (after a successful check) or off. Returns the new state. */
  setEnabled(on: boolean): Promise<{ ok: boolean; reason?: 'unavailable' | 'failed' }>;
  /** Re-reads the setting (after an import or delete everything). */
  reload(): Promise<void>;
}

const Ctx = createContext<AppLockValue | null>(null);

export function useAppLock(): AppLockValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppLock outside AppLockProvider');
  return v;
}

/**
 * F-23 app lock. The app stays mounted underneath (navigation, unsaved text),
 * but is hidden from sight and from VoiceOver while locked, and covered in the
 * app switcher whenever the lock is on.
 */
export function AppLockProvider({ children }: { children: ReactNode }) {
  const repos = useRepositories();
  const [enabled, setEnabledState] = useState<boolean | null>(null);
  const [locked, setLocked] = useState(true);
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const enabledRef = useRef(false);
  const backgroundAt = useRef<number | null>(null);

  const reload = useCallback(async () => {
    const on = await repos.settings.get('app_lock');
    enabledRef.current = on;
    setEnabledState(on);
    if (!on) setLocked(false);
  }, [repos]);

  useEffect(() => {
    void repos.settings.get('app_lock').then((on) => {
      enabledRef.current = on;
      setEnabledState(on);
      setLocked(on);
    });
  }, [repos]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') backgroundAt.current = Date.now();
      if (s === 'active') {
        const away = backgroundAt.current;
        backgroundAt.current = null;
        if (enabledRef.current && away != null && Date.now() - away >= RELOCK_AFTER_MS) setLocked(true);
      }
      setActive(s === 'active');
    });
    return () => sub.remove();
  }, []);

  const setEnabled = useCallback<AppLockValue['setEnabled']>(
    async (on) => {
      if (on) {
        if (!(await canLock())) return { ok: false, reason: 'unavailable' };
        if (!(await authenticate())) return { ok: false, reason: 'failed' };
      }
      await repos.settings.set('app_lock', on);
      enabledRef.current = on;
      setEnabledState(on);
      setLocked(false);
      return { ok: true };
    },
    [repos],
  );

  const value = useMemo(() => ({ enabled: !!enabled, setEnabled, reload }), [enabled, setEnabled, reload]);
  const showLock = enabled === true && locked;
  const cover = enabled === true && !locked && !active;
  const hidden = enabled !== false && (showLock || cover || enabled === null);

  return (
    <Ctx.Provider value={value}>
      <View
        style={styles.fill}
        accessibilityElementsHidden={hidden}
        importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
        pointerEvents={hidden ? 'none' : 'auto'}
      >
        {children}
      </View>
      {enabled === null || cover ? <Cover /> : null}
      {showLock ? <LockScreen onUnlocked={() => setLocked(false)} /> : null}
    </Ctx.Provider>
  );
}

/** Plain cover: while the setting loads, and in the app switcher. */
function Cover() {
  const { colors, accent } = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, styles.center, { backgroundColor: colors.bg }]} testID="lock-cover">
      <EchoMark color={accent} size={56} />
    </View>
  );
}

function LockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const { colors, accent } = useTheme();
  const [msg, setMsg] = useState<string | null>(null);
  const tried = useRef(false);
  const busy = useRef(false);
  const tryUnlock = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setMsg(null);
    const ok = await authenticate();
    busy.current = false;
    if (ok) onUnlocked();
    else setMsg(ar.lock.failed);
  }, [onUnlocked]);
  useEffect(() => {
    // Ask once by itself when the lock appears; after that, the button.
    if (tried.current || AppState.currentState === 'background') return;
    tried.current = true;
    void tryUnlock();
  }, [tryUnlock]);
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.center, styles.gap, { backgroundColor: colors.bg }]}
      accessibilityViewIsModal
    >
      <EchoMark color={accent} size={56} />
      <T variant="wordmark" accessibilityRole="header">
        {ar.brand}
      </T>
      <T variant="body" muted>
        {ar.lock.locked}
      </T>
      <Button label={ar.lock.unlock} kind="primary" onPress={tryUnlock} />
      <StatusMsg text={msg} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  gap: { gap: 14 },
});
