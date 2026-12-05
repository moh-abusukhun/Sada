import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ar } from '../../src/copy/ar';
import { useDb, useRepositories } from '../../src/db/RepositoriesProvider';
import { formatDayLong } from '../../src/domain/format';
import { calendarKey } from '../../src/domain/time';
import { useToday } from '../../src/hooks/useToday';
import {
  cancelBackupReminder,
  ensureNotificationPermission,
  scheduleBackupReminder,
} from '../../src/services/backupReminder';
import { shareExport } from '../../src/services/shareExport';
import { Button } from '../../src/ui/Button';
import { Muted, Row, StatusMsg } from '../../src/ui/bits';
import { Card } from '../../src/ui/Card';
import { Field } from '../../src/ui/Field';
import { useSaveStatus } from '../../src/ui/SaveStatus';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';
import { useTheme } from '../../src/ui/ThemeContext';
import { maxContentWidth, minTouch, space } from '../../src/ui/theme';

/** الإعدادات: name and your data (export + weekly backup reminder). Reminders, voice and lock come later. */
export default function SettingsScreen() {
  const { colors, accentText, accent } = useTheme();
  const repos = useRepositories();
  const db = useDb();
  const { track } = useSaveStatus();
  const { dayKey } = useToday();
  const [name, setName] = useState<string | null>(null);
  const [lastExport, setLastExport] = useState<number | null>(null);
  const [weekly, setWeekly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([
      repos.settings.get('name'),
      repos.settings.get('last_export_at'),
      repos.settings.get('backup_reminder'),
    ]).then(([n, l, w]) => {
      if (!alive) return;
      setName(n);
      setLastExport(l);
      setWeekly(w);
    });
    return () => {
      alive = false;
    };
  }, [repos]);

  const saveName = useCallback(
    (v: string) => {
      setName(v);
      void track(repos.settings.set('name', v)).catch(() => undefined);
    },
    [repos, track],
  );

  const doExport = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await shareExport(db, dayKey, ar.data.shareTitle);
      const at = Date.now();
      await track(repos.settings.set('last_export_at', at));
      setLastExport(at);
    } catch {
      setMsg(ar.data.exportFailed);
    } finally {
      setBusy(false);
    }
  };

  const toggleWeekly = async (on: boolean) => {
    setMsg(null);
    if (on) {
      if (!(await ensureNotificationPermission())) {
        setMsg(ar.data.weeklyDenied);
        return;
      }
      await scheduleBackupReminder();
    } else {
      await cancelBackupReminder().catch(() => undefined);
    }
    setWeekly(on);
    await track(repos.settings.set('backup_reminder', on));
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.flex, { backgroundColor: colors.bg }]}>
      <View style={styles.bar}>
        <Pressable
          accessibilityRole="button"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          style={styles.back}
        >
          <T variant="body" style={{ color: accentText }}>
            {ar.settings.back}
          </T>
        </Pressable>
      </View>
      <Screen>
        <T variant="pageTitle" accessibilityRole="header">
          {ar.settings.title}
        </T>
        {name != null ? (
          <Card title={ar.profile.title}>
            <Field label={ar.profile.field} value={name} onChangeText={saveName} />
          </Card>
        ) : null}
        <Card title={ar.data.title} why={ar.data.why}>
          <Row>
            <Button
              label={busy ? ar.data.exporting : ar.data.export}
              kind="primary"
              disabled={busy}
              onPress={doExport}
            />
          </Row>
          <Muted>
            {lastExport ? ar.data.lastExport(formatDayLong(calendarKey(new Date(lastExport)))) : ar.data.never}
          </Muted>
          <View style={styles.switchRow}>
            <T variant="body" style={styles.grow}>
              {ar.data.weekly}
            </T>
            <Switch
              accessibilityLabel={ar.data.weekly}
              value={weekly}
              onValueChange={toggleWeekly}
              trackColor={{ true: accent, false: colors.line }}
            />
          </View>
          {weekly ? <Muted>{ar.data.weeklyWhen}</Muted> : null}
          <StatusMsg text={msg} />
        </Card>
      </Screen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flex: 1 },
  bar: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: space.page, paddingTop: 8 },
  back: { minHeight: minTouch, justifyContent: 'center', alignSelf: 'flex-start' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: minTouch },
});
