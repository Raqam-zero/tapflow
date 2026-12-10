import '../global.css';

import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Uniwind } from 'uniwind';
import { useDesignTokens } from '@/shared/constants/theme';
import { automationEngine } from '@/shared/services/automationEngine';
import { useSettingsStore } from '@/shared/store/useSettingsStore';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const tokens = useDesignTokens();
  const themePreference = useSettingsStore((s) => s.themePreference);

  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    Uniwind.setTheme(themePreference);
  }, [themePreference]);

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

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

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
              contentStyle: { backgroundColor: tokens.canvas },
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="recorder"
              options={{
                presentation: 'fullScreenModal',
                animation: 'slide_from_bottom',
              }}
            />
            <Stack.Screen
              name="flow/[id]"
              options={{ animation: 'slide_from_right' }}
            />
          </Stack>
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
