import AsyncStorage from '@react-native-async-storage/async-storage';
import { Uniwind } from 'uniwind';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { setI18nLanguage, type AppLanguage } from '@/shared/i18n';
import type { DefaultSettingsValues } from '@/shared/schemas/flowSchemas';
import type { ThemePreference } from '@/shared/types/flow';

interface SettingsState {
  language: AppLanguage;
  themePreference: ThemePreference;
  defaultSpeedMultiplier: number;
  defaultCountdownSeconds: number;
  showTouchMarkers: boolean;
  hapticsEnabled: boolean;
  minimizeOnRecord: boolean;
  setLanguage: (lang: AppLanguage) => void;
  setThemePreference: (theme: ThemePreference) => void;
  updateDefaults: (values: DefaultSettingsValues) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      language: 'ar',
      themePreference: 'dark',
      defaultSpeedMultiplier: 1,
      defaultCountdownSeconds: 2,
      showTouchMarkers: true,
      hapticsEnabled: true,
      minimizeOnRecord: true,

      setLanguage: (language) => {
        setI18nLanguage(language);
        set({ language });
      },

      setThemePreference: (theme) => {
        Uniwind.setTheme(theme);
        set({ themePreference: theme });
      },

      updateDefaults: (values) => set(values),
    }),
    {
      name: 'tapflow-settings-v3',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.themePreference) {
          Uniwind.setTheme(state.themePreference);
        }
        if (state?.language) {
          setI18nLanguage(state.language);
        }
      },
    }
  )
);
