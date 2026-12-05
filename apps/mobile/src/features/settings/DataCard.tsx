import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ar } from '../../copy/ar';
import { useDb, useRepositories } from '../../db/RepositoriesProvider';
import { formatDayLong } from '../../domain/format';
import { calendarKey } from '../../domain/time';
import { useToday } from '../../hooks/useToday';
import {
  cancelBackupReminder,
  ensureNotificationPermission,
  scheduleBackupReminder,
} from '../../services/backupReminder';
import { deleteAllData } from '../../services/deleteAll';
import { CoachError } from '../../providers/coach';
import { aiMessage } from '../coach/aiMessage';
import { useVoice } from '../voice/VoiceStore';
import { importData, ImportError, parseExport } from '../../services/importData';
import { pickBackupText } from '../../services/pickBackup';
import { shareExport } from '../../services/shareExport';
import { Button } from '../../ui/Button';
import { Muted, Row, StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { useSaveStatus } from '../../ui/SaveStatus';
import { T } from '../../ui/Text';
import { SwitchRow } from './SwitchRow';

/**
 * F-23 بياناتك: export, weekly backup reminder, import (merge), and delete
 * everything behind a typed confirmation. `onChanged` runs after an import or
 * a delete, so the rest of Settings and the app re-read their data.
 */
export function DataCard({ onChanged }: { onChanged: () => void }) {
  const repos = useRepositories();
  const db = useDb();
  const { track } = useSaveStatus();
  const { dayKey } = useToday();
  const c = ar.data;
  const [loaded, setLoaded] = useState(false);
  const [lastExport, setLastExport] = useState<number | null>(null);
  const [weekly, setWeekly] = useState(false);
  const [busy, setBusy] = useState<'export' | 'import' | 'delete' | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState('');
  const voice = useVoice();
  const canDeleteVoice = voice.state === 'ready' && !voice.offline;
  const [alsoVoice, setAlsoVoice] = useState(false);

  useEffect(() => {
    let alive = true;
    void Promise.all([repos.settings.get('last_export_at'), repos.settings.get('backup_reminder')]).then(([l, w]) => {
      if (!alive) return;
      setLastExport(l);
      setWeekly(w);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
  }, [repos]);

  const doExport = async () => {
    setBusy('export');
    setMsg(null);
    try {
      await shareExport(db, dayKey, c.shareTitle);
      const at = Date.now();
      await track(repos.settings.set('last_export_at', at));
      setLastExport(at);
    } catch {
      setMsg(c.exportFailed);
    } finally {
      setBusy(null);
    }
  };

  const toggleWeekly = async (on: boolean) => {
    setMsg(null);
    if (on) {
      if (!(await ensureNotificationPermission())) {
        setMsg(c.weeklyDenied);
        return;
      }
      await scheduleBackupReminder();
    } else {
      await cancelBackupReminder().catch(() => undefined);
    }
    setWeekly(on);
    await track(repos.settings.set('backup_reminder', on));
  };

  const doImport = async () => {
    setMsg(null);
    setBusy('import');
    try {
      const text = await pickBackupText();
      if (text == null) return;
      const sum = await importData(db, parseExport(text));
      setMsg(c.imported(sum.added, sum.updated));
      const [l, w] = await Promise.all([repos.settings.get('last_export_at'), repos.settings.get('backup_reminder')]);
      setLastExport(l);
      setWeekly(w);
      onChanged();
    } catch (e) {
      setMsg(e instanceof ImportError ? c.importErrors[e.code] : c.importErrors.failed);
    } finally {
      setBusy(null);
    }
  };

  const doDelete = async () => {
    setMsg(null);
    setBusy('delete');
    try {
      // The cloned voice first: if the provider can't be reached, nothing on the phone is lost yet.
      if (alsoVoice && canDeleteVoice) await voice.remove();
      await deleteAllData(db);
      setConfirming(false);
      setAlsoVoice(false);
      setTyped('');
      setLastExport(null);
      setWeekly(false);
      setMsg(c.deleted);
      onChanged();
    } catch (e) {
      setMsg(e instanceof CoachError ? aiMessage(e) : c.deleteFailed);
    } finally {
      setBusy(null);
    }
  };

  if (!loaded) return null;
  return (
    <Card title={c.title} why={c.why}>
      <Row>
        <Button
          label={busy === 'export' ? c.exporting : c.export}
          kind="primary"
          disabled={busy != null}
          onPress={doExport}
        />
      </Row>
      <Muted>{lastExport ? c.lastExport(formatDayLong(calendarKey(new Date(lastExport)))) : c.never}</Muted>
      <SwitchRow label={c.weekly} value={weekly} onChange={toggleWeekly} />
      {weekly ? <Muted>{c.weeklyWhen}</Muted> : null}
      <T variant="why" muted>
        {c.importWhy}
      </T>
      <Row>
        <Button label={busy === 'import' ? c.importing : c.import} disabled={busy != null} onPress={doImport} />
      </Row>
      <StatusMsg text={msg} />
      <View style={{ gap: 10 }}>
        <T variant="why" muted>
          {c.deleteWhy}
        </T>
        {confirming ? (
          <>
            <Field label={c.deleteConfirm} value={typed} onChangeText={setTyped} />
            {canDeleteVoice ? <SwitchRow label={c.deleteVoiceToo} value={alsoVoice} onChange={setAlsoVoice} /> : null}
            <Row>
              <Button
                label={c.deleteNow}
                kind="danger"
                disabled={typed.trim() !== c.deleteWord || busy != null}
                onPress={doDelete}
              />
              <Button
                label={ar.common.cancel}
                onPress={() => {
                  setConfirming(false);
                  setTyped('');
                }}
              />
            </Row>
          </>
        ) : (
          <Row>
            <Button label={c.deleteTitle} kind="danger" disabled={busy != null} onPress={() => setConfirming(true)} />
          </Row>
        )}
      </View>
    </Card>
  );
}
