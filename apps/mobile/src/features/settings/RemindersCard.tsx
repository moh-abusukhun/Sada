import { useEffect, useState } from 'react';
import { ar } from '../../copy/ar';
import { useRepositories } from '../../db/RepositoriesProvider';
import { ensureNotificationPermission } from '../../services/backupReminder';
import { applyReminder, type ReminderKind, type ReminderSetting } from '../../services/reminders';
import { StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { useSaveStatus } from '../../ui/SaveStatus';
import { TimeField } from '../../ui/TimeField';
import { SwitchRow } from './SwitchRow';

const KINDS: ReminderKind[] = ['morning', 'evening'];

/** F-18: a daily reminder for the morning and the evening session, each with its time. */
export function RemindersCard() {
  const repos = useRepositories();
  const { track } = useSaveStatus();
  const [state, setState] = useState<Record<ReminderKind, ReminderSetting> | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void Promise.all([repos.settings.get('morning_reminder'), repos.settings.get('evening_reminder')]).then(
      ([morning, evening]) => alive && setState({ morning, evening }),
    );
    return () => {
      alive = false;
    };
  }, [repos]);

  if (!state) return null;

  const update = async (kind: ReminderKind, next: ReminderSetting) => {
    setMsg(null);
    if (next.on && !(await ensureNotificationPermission())) {
      setMsg(ar.data.weeklyDenied);
      return;
    }
    setState((s) => (s ? { ...s, [kind]: next } : s));
    await track(repos.settings.set(kind === 'morning' ? 'morning_reminder' : 'evening_reminder', next)).catch(
      () => undefined,
    );
    await applyReminder(kind, next).catch(() => undefined);
  };

  return (
    <Card title={ar.reminders.title} why={ar.reminders.why}>
      {KINDS.map((k) => (
        <SwitchRow
          key={k}
          label={ar.reminders[k]}
          value={state[k].on}
          onChange={(on) => update(k, { ...state[k], on })}
        >
          <TimeField
            label={ar.reminders.time(ar.reminders[k])}
            value={state[k].time}
            onChange={(time) => update(k, { ...state[k], time })}
          />
        </SwitchRow>
      ))}
      <StatusMsg text={msg} />
    </Card>
  );
}
