import { Uniwind } from 'uniwind';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { setI18nLanguage, type AppLanguage } from '@/shared/i18n';
import type { DefaultSettingsValues } from '@/shared/schemas/flowSchemas';
import { secureStorage } from '@/shared/services/secureStorage';
import type {
  OnCompleteAction,
  RecordingMode,
  ThemePreference,
} from '@/shared/types/flow';

export interface RecordingFilterSettings {
  recordingMode: RecordingMode;
  recordClicks: boolean;
  recordScrolls: boolean;
  recordText: boolean;
  recordDelays: boolean;
  defaultOnComplete: OnCompleteAction;
}

interface SettingsState extends RecordingFilterSettings {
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
  updateRecordingFilters: (patch: Partial<RecordingFilterSettings>) => void;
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
      recordingMode: 'smart',
      recordClicks: true,
      recordScrolls: true,
      recordText: true,
      recordDelays: true,
      defaultOnComplete: 'return_app',

      setLanguage: (language) => {
        setI18nLanguage(language);
        set({ language });
      },

      setThemePreference: (theme) => {
        Uniwind.setTheme(theme);
        set({ themePreference: theme });
      },

      updateDefaults: (values) => set(values),

      updateRecordingFilters: (patch) => set((state) => ({ ...state, ...patch })),
    }),
    {
      name: 'tapflow-settings-v3',
      storage: createJSONStorage(() => secureStorage),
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
