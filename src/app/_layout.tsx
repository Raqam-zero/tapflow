import '../global.css';

import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
  useFonts,
} from '@expo-google-fonts/cairo';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import React, { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';
import { RecorderModal } from '@/features/recorder/RecorderModal';
import { useDesignTokens } from '@/shared/constants/theme';
import { setI18nLanguage } from '@/shared/i18n';
import { automationEngine } from '@/shared/services/automationEngine';
import { useSettingsStore } from '@/shared/store/useSettingsStore';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const tokens = useDesignTokens();
  const themePreference = useSettingsStore((s) => s.themePreference);
  const language = useSettingsStore((s) => s.language);
  const [updatesReady, setUpdatesReady] = useState(
    __DEV__ || Platform.OS === 'web' || !Updates.isEnabled
  );

  const [fontsLoaded, fontError] = useFonts({
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });

  useEffect(() => {
    Uniwind.setTheme(themePreference);
  }, [themePreference]);

  useEffect(() => {
    setI18nLanguage(language);
  }, [language]);

  // Checks for and downloads any new OTA update before allowing the splash screen to hide.
  useEffect(() => {
    if (updatesReady) return;
    let cancelled = false;

    const checkAndApplyUpdate = async () => {
      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          const fetched = await Updates.fetchUpdateAsync();
          if (fetched.isNew) {
            await Updates.reloadAsync();
            return;
          }
        }
      } catch {
        // Proceed with cached bundle if offline or update server is unreachable.
      }
      if (!cancelled) {
        setUpdatesReady(true);
      }
    };

    void checkAndApplyUpdate();
    return () => {
      cancelled = true;
    };
  }, [updatesReady]);

  // Refreshes native Android permissions whenever the user returns from system settings.
  useEffect(() => {
    automationEngine.registerNativeListeners();
    void automationEngine.refreshPermissions();

    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void automationEngine.refreshPermissions();
      }
    });
    return () => sub.remove();
  }, []);

  const isAppReady = (fontsLoaded || Boolean(fontError)) && updatesReady;

  useEffect(() => {
    if (isAppReady) {
      void SplashScreen.hideAsync();
    }
  }, [isAppReady]);

  if (!isAppReady) return null;

  return (
    <GestureHandlerRootView
      style={[styles.root, { backgroundColor: tokens.canvas }]}
    >
      <SafeAreaProvider>
        <BottomSheetModalProvider>
          <StatusBar style={tokens.isDark ? 'light' : 'dark'} />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: tokens.canvas },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="flow/[id]"
              options={{ presentation: 'fullScreenModal', animation: 'fade' }}
            />
            <Stack.Screen
              name="runs"
              options={{ presentation: 'fullScreenModal', animation: 'fade' }}
            />
          </Stack>
          <RecorderModal />
        </BottomSheetModalProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
