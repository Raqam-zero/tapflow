import { zodResolver } from '@hookform/resolvers/zod';
import * as Haptics from 'expo-haptics';
import { Languages, Moon, Smartphone, Sun } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Platform, ScrollView, Text, View } from 'react-native';
import { DefaultsFormCard } from '@/features/settings/components/DefaultsFormCard';
import { PermissionsCard } from '@/features/settings/components/PermissionsCard';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { useFloatingFooterOffset } from '@/shared/components/FloatingTabBar';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n, type AppLanguage } from '@/shared/i18n';
import {
  defaultSettingsSchema,
  type DefaultSettingsValues,
} from '@/shared/schemas/flowSchemas';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import { useSettingsStore } from '@/shared/store/useSettingsStore';
import type { ThemePreference } from '@/shared/types/flow';

export function SettingsScreen() {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();

  const permissions = useRecorderStore((s) => s.permissions);
  const language = useSettingsStore((s) => s.language);
  const setLanguage = useSettingsStore((s) => s.setLanguage);
  const themePreference = useSettingsStore((s) => s.themePreference);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);
  const defaultSpeedMultiplier = useSettingsStore(
    (s) => s.defaultSpeedMultiplier
  );
  const defaultCountdownSeconds = useSettingsStore(
    (s) => s.defaultCountdownSeconds
  );
  const showTouchMarkers = useSettingsStore((s) => s.showTouchMarkers);
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled);
  const minimizeOnRecord = useSettingsStore((s) => s.minimizeOnRecord);
  const updateDefaults = useSettingsStore((s) => s.updateDefaults);

  const [savedNotice, setSavedNotice] = useState(false);

  const { control, handleSubmit, reset } = useForm<DefaultSettingsValues>({
    resolver: zodResolver(defaultSettingsSchema),
    defaultValues: {
      defaultSpeedMultiplier,
      defaultCountdownSeconds,
      showTouchMarkers,
      hapticsEnabled,
      minimizeOnRecord,
    },
  });

  useEffect(() => {
    reset({
      defaultSpeedMultiplier,
      defaultCountdownSeconds,
      showTouchMarkers,
      hapticsEnabled,
      minimizeOnRecord,
    });
  }, [
    defaultSpeedMultiplier,
    defaultCountdownSeconds,
    showTouchMarkers,
    hapticsEnabled,
    minimizeOnRecord,
    reset,
  ]);

  const handleSave = (values: DefaultSettingsValues) => {
    updateDefaults(values);
    if (Platform.OS !== 'web') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const languages: { key: AppLanguage; label: string }[] = [
    { key: 'ar', label: t('settings.arabic') },
    { key: 'en', label: t('settings.english') },
  ];

  const themes: { key: ThemePreference; label: string }[] = [
    { key: 'dark', label: t('settings.dark') },
    { key: 'light', label: t('settings.light') },
    { key: 'system', label: t('settings.system') },
  ];

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: bottomOffset,
          paddingHorizontal: 16,
          gap: 14,
        }}
      >
        <PermissionsCard permissions={permissions} />

        <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-3">
          <View className={`${rowDir} items-center gap-2`}>
            <Languages size={18} color={tokens.ink} />
            <Text className={`text-[16px] font-bold text-ink ${textAlign}`}>
              {t('settings.languageTitle')}
            </Text>
          </View>
          <View className={`${rowDir} gap-2`}>
            {languages.map((item) => {
              const active = language === item.key;
              return (
                <ScalePressable
                  key={item.key}
                  onPress={() => setLanguage(item.key)}
                  scaleTo={0.95}
                  containerClassName="flex-1"
                  className={`h-11 rounded-full items-center justify-center ${
                    active ? 'bg-accent' : 'bg-well'
                  }`}
                >
                  <Text
                    className={`text-[14px] ${
                      active
                        ? 'font-bold text-on-accent'
                        : 'font-medium text-ink-secondary'
                    }`}
                  >
                    {item.label}
                  </Text>
                </ScalePressable>
              );
            })}
          </View>
        </View>

        <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-3">
          <Text className={`text-[16px] font-bold text-ink ${textAlign}`}>
            {t('settings.appearanceTitle')}
          </Text>
          <View className={`${rowDir} gap-2`}>
            {themes.map((item) => {
              const active = themePreference === item.key;
              const iconColor = active ? tokens.onAccent : tokens.inkSecondary;
              return (
                <ScalePressable
                  key={item.key}
                  onPress={() => setThemePreference(item.key)}
                  scaleTo={0.95}
                  containerClassName="flex-1"
                  className={`h-11 rounded-full ${rowDir} items-center justify-center gap-1.5 ${
                    active ? 'bg-accent' : 'bg-well'
                  }`}
                >
                  {item.key === 'dark' ? (
                    <Moon size={15} color={iconColor} />
                  ) : item.key === 'light' ? (
                    <Sun size={15} color={iconColor} />
                  ) : (
                    <Smartphone size={15} color={iconColor} />
                  )}
                  <Text
                    className={`text-[13px] ${
                      active
                        ? 'font-semibold text-on-accent'
                        : 'font-medium text-ink-secondary'
                    }`}
                  >
                    {item.label}
                  </Text>
                </ScalePressable>
              );
            })}
          </View>
        </View>

        <DefaultsFormCard control={control} />
      </ScrollView>

      <EdgeFadeShadows />
      <FloatingHeader
        title={t('settings.title')}
        subtitle={savedNotice ? t('settings.savedNotice') : undefined}
        onConfirmPress={() => {
          void handleSubmit(handleSave)();
        }}
      />
    </View>
  );
}
