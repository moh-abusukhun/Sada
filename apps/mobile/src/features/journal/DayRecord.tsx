import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ar } from '../../copy/ar';
import { formatDayLong } from '../../domain/format';
import { Chip, Muted } from '../../ui/bits';
import { T } from '../../ui/Text';
import { useTheme } from '../../ui/ThemeContext';
import { fonts, minTouch, radius } from '../../ui/theme';
import { journalRows } from './rows';
import type { JournalEntry } from './useJournal';

/** Prototype `details.dayrec`: long date + evidence chip; opens to the day's labelled rows. */
export function DayRecord({ entry, initiallyOpen }: { entry: JournalEntry; initiallyOpen: boolean }) {
  const { colors } = useTheme();
  const [open, setOpen] = useState(initiallyOpen);
  const date = formatDayLong(entry.date);
  const rows = entry.day
    ? journalRows(entry.day, entry.captures)
    : entry.captures.length
      ? journalRows(emptyContent(entry.date), entry.captures)
      : [];
  return (
    <View style={[styles.rec, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${date}، ${ar.journal.evidenceChip(entry.evidence)}`}
        onPress={() => setOpen((o) => !o)}
        style={styles.summary}
      >
        <T variant="body" style={{ fontFamily: fonts.bodySemiBold }}>
          {date}
        </T>
        <Chip label={ar.journal.evidenceChip(entry.evidence)} />
      </Pressable>
      {open ? (
        <View style={styles.body}>
          {rows.length ? (
            rows.map(([label, value]) => (
              <View key={label} style={styles.row}>
                <T variant="why" muted style={{ fontSize: 13 }}>
                  {label}
                </T>
                <T variant="body" selectable>
                  {value}
                </T>
              </View>
            ))
          ) : (
            <Muted>{ar.journal.onlyEvidence}</Muted>
          )}
        </View>
      ) : null}
    </View>
  );
}

function emptyContent(date: string) {
  return {
    date,
    wake: null,
    wish: null,
    outcome: null,
    obstacle: null,
    cue: null,
    action: null,
    writing: null,
    dream: null,
    selfTalk: null,
    question: null,
    incubProblem: null,
    incubPrep: null,
    incubBack: null,
    napQuestion: null,
    napNote: null,
    vizDone: false,
    affDone: false,
    dreamDone: false,
  };
}

const styles = StyleSheet.create({
  rec: { borderWidth: 1, borderRadius: radius.card, paddingHorizontal: 16 },
  summary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    minHeight: minTouch,
    paddingVertical: 13,
  },
  body: { paddingBottom: 14, gap: 2 },
  row: { marginTop: 8 },
});
