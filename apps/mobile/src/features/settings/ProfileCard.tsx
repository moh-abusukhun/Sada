import { useCallback, useEffect, useState } from 'react';
import { ar } from '../../copy/ar';
import { useRepositories } from '../../db/RepositoriesProvider';
import { Card } from '../../ui/Card';
import { Field } from '../../ui/Field';
import { useSaveStatus } from '../../ui/SaveStatus';

/** Your name, used by "كلمة لنفسك بالاسم" (F-12). */
export function ProfileCard() {
  const repos = useRepositories();
  const { track } = useSaveStatus();
  const [name, setName] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    void repos.settings.get('name').then((n) => alive && setName(n));
    return () => {
      alive = false;
    };
  }, [repos]);
  const save = useCallback(
    (v: string) => {
      setName(v);
      void track(repos.settings.set('name', v)).catch(() => undefined);
    },
    [repos, track],
  );
  if (name == null) return null;
  return (
    <Card title={ar.profile.title}>
      <Field label={ar.profile.field} value={name} onChangeText={save} />
    </Card>
  );
}
