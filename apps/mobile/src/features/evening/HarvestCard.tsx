import { ar } from '../../copy/ar';
import { List, ListItem } from '../../ui/bits';
import { Card } from '../../ui/Card';
import { T } from '../../ui/Text';
import { useTodayStore } from '../today/TodayStore';
import { harvestLines } from './harvest';

/** F-13 حصاد اليوم: read-only summary of the day. */
export function HarvestCard() {
  const { data } = useTodayStore();
  if (!data) return null;
  const lines = harvestLines({
    wish: data.day.wish,
    evidenceTotal: data.evidenceTotal,
    capturesCount: data.captures.length,
    incubBack: data.day.incubBack,
  });
  return (
    <Card title={ar.evening.harvest.title}>
      <List>
        {lines.map((t) => (
          <ListItem key={t}>
            <T variant="body" style={{ flex: 1 }}>
              {t}
            </T>
          </ListItem>
        ))}
      </List>
    </Card>
  );
}
