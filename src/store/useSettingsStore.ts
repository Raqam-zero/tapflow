import AsyncStorage from '@react-native-async-storage/async-storage';
import { Uniwind } from 'uniwind';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { DefaultSettingsFormValues } from '@/schemas/flowSchemas';
import type { EngineMode, ThemePreference } from '@/types/flow';

interface SettingsState {
  themePreference: ThemePreference;
  defaultSpeedMultiplier: number;
  defaultCountdownSeconds: number;
  defaultLoopDelayMs: number;
  showTouchMarkers: boolean;
  hapticsEnabled: boolean;
  minimizeOnRecord: boolean;
  preferredEngineMode: EngineMode;
  setThemePreference: (theme: ThemePreference) => void;
  setPreferredEngineMode: (mode: EngineMode) => void;
  updatePlaybackDefaults: (values: DefaultSettingsFormValues) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'dark',
      defaultSpeedMultiplier: 1,
      defaultCountdownSeconds: 2,
      defaultLoopDelayMs: 800,
      showTouchMarkers: true,
      hapticsEnabled: true,
      minimizeOnRecord: true,
      preferredEngineMode: 'interactive_sandbox',

      setThemePreference: (theme) => {
        Uniwind.setTheme(theme);
        set({ themePreference: theme });
      },

      setPreferredEngineMode: (mode) => set({ preferredEngineMode: mode }),

      updatePlaybackDefaults: (values) =>
        set({
          defaultSpeedMultiplier: values.defaultSpeedMultiplier,
          defaultCountdownSeconds: values.defaultCountdownSeconds,
          defaultLoopDelayMs: values.defaultLoopDelayMs,
          showTouchMarkers: values.showTouchMarkers,
          hapticsEnabled: values.hapticsEnabled,
          minimizeOnRecord: values.minimizeOnRecord,
        }),
    }),
    {
      name: 'tapflow-settings-v1',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.themePreference) {
          Uniwind.setTheme(state.themePreference);
        }
      },
    }
  )
);
