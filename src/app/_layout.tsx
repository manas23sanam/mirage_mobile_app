import { useEffect } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import HamburgerOverlay from '../components/HamburgerOverlay';
import { requestNotificationPermissions, scheduleHydrationReminders } from '../utils/notifications';
import { useAuthStore } from '../store/useAuthStore';
import CustomAlert from '../components/CustomAlert';
import { supabase } from '../lib/supabaseClient';

export default function RootLayout() {
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const { user, setSession, setUser } = useAuthStore();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    requestNotificationPermissions().then(granted => {
      if (granted) scheduleHydrationReminders();
    });
  }, []);

  useEffect(() => {
    if (!navigationState?.key) return; // Wait for navigation to be ready

    const inAuthGroup = segments[0] === '(auth)';
    const atRoot = segments.length === 0;

    if (user && (inAuthGroup || atRoot)) {
      setTimeout(() => router.replace('/(tabs)/dashboard'), 1);
    } else if (!user && !inAuthGroup && !atRoot) {
      setTimeout(() => router.replace('/'), 1);
    }
  }, [user, segments, navigationState?.key]);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#10141e' }}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#10141e' } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(hamburger)" />
      </Stack>
      <CustomAlert />
      <HamburgerOverlay />
    </GestureHandlerRootView>
  );
}
