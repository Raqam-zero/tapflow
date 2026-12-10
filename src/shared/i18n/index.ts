import * as Localization from 'expo-localization';
import i18next, { changeLanguage, use as registerPlugin } from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { ar } from '@/shared/i18n/ar';
import { en } from '@/shared/i18n/en';

export type AppLanguage = 'ar' | 'en';

function detectInitialLanguage(): AppLanguage {
  const code = Localization.getLocales()[0]?.languageCode;
  return code === 'en' ? 'en' : 'ar';
}

if (!i18next.isInitialized) {
  void registerPlugin(initReactI18next).init({
    resources: {
      ar: { translation: ar },
      en: { translation: en },
    },
    lng: 'ar',
    fallbackLng: detectInitialLanguage(),
    interpolation: {
      escapeValue: false,
    },
  });
}

export function setI18nLanguage(lang: AppLanguage): void {
  if (i18next.language !== lang) {
    void changeLanguage(lang);
  }
}

export function useAppI18n() {
  const { t, i18n: instance } = useTranslation();
  const language: AppLanguage = instance.language === 'en' ? 'en' : 'ar';
  const isRTL = language === 'ar';
  return { t, language, isRTL };
}

export default i18next;
