import AsyncStorage from '@react-native-async-storage/async-storage';
import { Uniwind } from 'uniwind';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { DefaultSettingsValues } from '@/shared/schemas/flowSchemas';
import type { ThemePreference } from '@/shared/types/flow';

interface SettingsState {
  themePreference: ThemePreference;
  defaultSpeedMultiplier: number;
  defaultCountdownSeconds: number;
  showTouchMarkers: boolean;
  hapticsEnabled: boolean;
  minimizeOnRecord: boolean;
  setThemePreference: (theme: ThemePreference) => void;
  updateDefaults: (values: DefaultSettingsValues) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      themePreference: 'dark',
      defaultSpeedMultiplier: 1,
      defaultCountdownSeconds: 2,
      showTouchMarkers: true,
      hapticsEnabled: true,
      minimizeOnRecord: true,

      setThemePreference: (theme) => {
        Uniwind.setTheme(theme);
        set({ themePreference: theme });
      },

      updateDefaults: (values) => set(values),
    }),
    {
      name: 'tapflow-settings-v2',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.themePreference) {
          Uniwind.setTheme(state.themePreference);
        }
      },
    }
  )
);
