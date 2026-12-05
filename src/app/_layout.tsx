import { BarlowCondensed_600SemiBold, BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { router, Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '@/components/AnimatedSplash';
import { AuthProvider, useAuth } from '@/lib/auth';
import { TournamentProvider } from '@/lib/tournament';
import { api, realtime } from '@/lib/client';
import { listenForTaps, routeForData } from '@/lib/push';
import { colors, fonts } from '@/lib/theme';
import { ToastProvider, useToast } from '@/lib/toast';
import type { Notification } from '@/lib/types';

SplashScreen.preventAutoHideAsync().catch(() => {});

/** Realtime notifications → banner + unread badge; push taps → navigation. */
function NotificationBridge() {
  const toast = useToast();
  const { setUnread, user } = useAuth();
  useEffect(() => {
    const off = realtime().on('notification', (n: Notification) => {
      if (user) setUnread((u) => u + 1);
      toast({ title: n.title, body: n.body, href: routeForData(n.data) });
    });
    return off;
  }, [toast, setUnread, user]);
  useEffect(() => listenForTaps((href) => router.push(href as any)), []);
  return null;
}

function RootStack() {
  const { ready } = useAuth();
  // The animated splash hides the native one as it appears, plays the logo intro, then fades out once
  // auth is ready. It keeps the same place in the tree so it is never remounted mid-animation.
  return (
    <>
      {ready && <AppStack />}
      <AnimatedSplash ready={ready} />
    </>
  );
}

/** Counts a view for every screen the user opens (admin dashboard: Website & app views). */
function ScreenViews() {
  const path = usePathname();
  useEffect(() => {
    if (path) api.post('/views', { path, source: 'app' }).catch(() => {});
  }, [path]);
  return null;
}

function AppStack() {
  return (
    <>
      <NotificationBridge />
      <ScreenViews />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.navy900 },
          headerTintColor: colors.white,
          headerTitleStyle: { fontFamily: fonts.display, fontSize: 22 },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: colors.bg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="match/[id]" options={{ title: 'Match Centre' }} />
        <Stack.Screen name="team/[id]" options={{ title: 'Team' }} />
        <Stack.Screen name="player/[id]" options={{ title: 'Player' }} />
        <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
        <Stack.Screen name="my-cricket" options={{ title: 'My Matches' }} />
        <Stack.Screen name="sponsors" options={{ title: 'Sponsors' }} />
        <Stack.Screen name="auth/login" options={{ title: 'Log in', presentation: 'modal' }} />
        <Stack.Screen name="auth/register" options={{ title: 'Create account' }} />
        <Stack.Screen name="auth/forgot" options={{ title: 'Reset password' }} />
        <Stack.Screen name="profile/edit" options={{ title: 'Edit profile' }} />
        <Stack.Screen name="profile/delete" options={{ title: 'Delete account' }} />
        <Stack.Screen name="my-teams/index" options={{ title: 'My Teams' }} />
        <Stack.Screen name="my-teams/create" options={{ title: 'Create Team' }} />
        <Stack.Screen name="my-teams/[id]" options={{ title: 'Manage Team' }} />
        <Stack.Screen name="my-teams/player" options={{ title: 'Player', presentation: 'modal' }} />
        <Stack.Screen name="scoring/index" options={{ title: 'Score Matches' }} />
        <Stack.Screen name="scoring/[id]" options={{ title: 'Scoring' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  if (!loaded && !fontError) return null;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider>
        <TournamentProvider>
        <ToastProvider>
          <RootStack />
        </ToastProvider>
        </TournamentProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
