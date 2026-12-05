// Per-weight imports so only the five weights used are bundled.
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { ReemKufi_500Medium } from '@expo-google-fonts/reem-kufi/500Medium';
import { ReemKufi_700Bold } from '@expo-google-fonts/reem-kufi/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import { Component, Suspense, useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DATABASE_NAME } from '../src/db/constants';
import { migrate } from '../src/db/migrations';
import { RepositoriesProvider, useRepositories } from '../src/db/RepositoriesProvider';
import { phaseFor } from '../src/domain/time';
import { AppLockProvider } from '../src/features/lock/AppLock';
import { CoachProvider } from '../src/providers/CoachProvider';
import { HiddenMessagesProvider } from '../src/features/hidden/HiddenMessages';
import { SoundProvider } from '../src/features/sound/SoundStore';
import { VoiceStoreProvider } from '../src/features/voice/VoiceStore';
import { useNotificationDeepLinks } from '../src/services/deepLinks';
import { configureNotifications } from '../src/services/notifications';
import { syncReminders } from '../src/services/reminders';
import { ThemeProvider, useTheme } from '../src/ui/ThemeContext';
import { DbErrorScreen } from '../src/ui/DbErrorScreen';
import { SaveStatusProvider } from '../src/ui/SaveStatus';

void SplashScreen.preventAutoHideAsync();
configureNotifications();

export default function RootLayout() {
  // Fonts ship inside the app bundle (OFL), never fetched from Google at runtime.
  const [fontsLoaded, fontError] = useFonts({
    ReemKufi_500Medium,
    ReemKufi_700Bold,
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
  });
  const ready = fontsLoaded || !!fontError;

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider initialPhase={phaseFor(new Date())}>
        <Root />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { colors, scheme } = useTheme();
  return (
    // `direction: 'rtl'` mirrors layout even if Expo Go has not applied the
    // native RTL flag yet (it takes effect on the next launch).
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <DbGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />
      </DbGate>
    </View>
  );
}

/** Opens the database and runs migrations before the first screen renders. */
function DbGate({ children }: { children: ReactNode }) {
  return (
    <DbErrorBoundary>
      <Suspense fallback={<HideSplashOnUnmount keep />}>
        <SQLiteProvider databaseName={DATABASE_NAME} onInit={(db) => migrate(db).then(() => undefined)} useSuspense>
          <HideSplashOnUnmount />
          <RepositoriesProvider>
            <SaveStatusProvider>
              <AppLockProvider>
                <CoachProvider>
                  <VoiceStoreProvider>
                    <SoundProvider>
                      <HiddenMessagesProvider>
                        {children}
                        <Startup />
                      </HiddenMessagesProvider>
                    </SoundProvider>
                  </VoiceStoreProvider>
                </CoachProvider>
              </AppLockProvider>
            </SaveStatusProvider>
          </RepositoriesProvider>
        </SQLiteProvider>
      </Suspense>
    </DbErrorBoundary>
  );
}

/** Once the database is open: re-apply reminders and follow tapped notifications (F-18). */
function Startup() {
  const repos = useRepositories();
  useNotificationDeepLinks();
  useEffect(() => {
    void syncReminders(repos);
  }, [repos]);
  return null;
}

/** Hides the splash screen once real content mounts. */
function HideSplashOnUnmount({ keep }: { keep?: boolean }) {
  useEffect(() => {
    if (!keep) void SplashScreen.hideAsync();
  }, [keep]);
  return null;
}

class DbErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch() {
    void SplashScreen.hideAsync();
  }
  render() {
    return this.state.error ? <DbErrorScreen /> : this.props.children;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, direction: 'rtl' },
});
