import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ar } from '../../src/copy/ar';
import { useRepositories } from '../../src/db/RepositoriesProvider';
import { useHidden } from '../../src/features/hidden/HiddenMessages';
import { useAppLock } from '../../src/features/lock/AppLock';
import { CoachCard } from '../../src/features/settings/CoachCard';
import { DataCard } from '../../src/features/settings/DataCard';
import { HiddenCard } from '../../src/features/settings/HiddenCard';
import { LockCard } from '../../src/features/settings/LockCard';
import { ProfileCard } from '../../src/features/settings/ProfileCard';
import { RemindersCard } from '../../src/features/settings/RemindersCard';
import { VoiceCard } from '../../src/features/settings/VoiceCard';
import { useSound } from '../../src/features/sound/SoundStore';
import { useVoice } from '../../src/features/voice/VoiceStore';
import { useCoach } from '../../src/providers/CoachProvider';
import { syncReminders } from '../../src/services/reminders';
import { Screen } from '../../src/ui/Screen';
import { T } from '../../src/ui/Text';
import { useTheme } from '../../src/ui/ThemeContext';
import { maxContentWidth, minTouch, space } from '../../src/ui/theme';

/** الإعدادات: name, reminders, coach, your voice, hidden messages, your data, app lock. */
export default function SettingsScreen() {
  const { colors, accentText } = useTheme();
  const repos = useRepositories();
  const lock = useAppLock();
  const coach = useCoach();
  const sound = useSound();
  const hidden = useHidden();
  const voice = useVoice();
  // Bumped after an import or delete: the cards remount and re-read their settings.
  const [version, setVersion] = useState(0);
  const onDataChanged = () => {
    setVersion((v) => v + 1);
    void lock.reload();
    void coach.reload();
    void voice.refresh();
    void sound.reload();
    void hidden.reload();
    void syncReminders(repos);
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
        <ProfileCard key={`p${version}`} />
        <RemindersCard key={`r${version}`} />
        <CoachCard key={`c${version}`} />
        <VoiceCard />
        <HiddenCard />
        <DataCard onChanged={onDataChanged} />
        <LockCard />
      </Screen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  bar: { width: '100%', maxWidth: maxContentWidth, alignSelf: 'center', paddingHorizontal: space.page, paddingTop: 8 },
  back: { minHeight: minTouch, justifyContent: 'center', alignSelf: 'flex-start' },
});
