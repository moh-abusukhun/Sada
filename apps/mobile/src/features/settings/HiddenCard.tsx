import { ar } from '../../copy/ar';
import { Card } from '../../ui/Card';
import { useHidden } from '../hidden/HiddenMessages';
import { SwitchRow } from './SwitchRow';

/** Settings → hidden messages (F-21): the same switch as in the affirmations card. */
export function HiddenCard() {
  const hidden = useHidden();
  return (
    <Card title={ar.hidden.title} why={ar.hidden.experiment}>
      <SwitchRow label={ar.hidden.toggle} value={hidden.on} onChange={(v) => void hidden.setOn(v)} />
    </Card>
  );
}
