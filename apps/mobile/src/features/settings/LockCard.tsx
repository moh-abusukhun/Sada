import { useState } from 'react';
import { ar } from '../../copy/ar';
import { StatusMsg } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { useAppLock } from '../lock/AppLock';
import { SwitchRow } from './SwitchRow';

/** F-23 app lock: Face ID or the device passcode. Turning it on asks once to confirm. */
export function LockCard() {
  const lock = useAppLock();
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <Card title={ar.lock.title} why={ar.lock.why}>
      <SwitchRow
        label={ar.lock.title}
        value={lock.enabled}
        onChange={async (on) => {
          setMsg(null);
          const r = await lock.setEnabled(on);
          if (!r.ok) setMsg(r.reason === 'unavailable' ? ar.lock.unavailable : ar.lock.failed);
        }}
      />
      <StatusMsg text={msg} />
    </Card>
  );
}
