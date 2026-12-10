import { Moon, Smartphone, Sun } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { DefaultsFormCard } from '@/features/settings/components/DefaultsFormCard';
import { PermissionsCard } from '@/features/settings/components/PermissionsCard';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { useFloatingFooterOffset } from '@/shared/components/FloatingTabBar';
import { useDesignTokens } from '@/shared/constants/theme';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import { useSettingsStore } from '@/shared/store/useSettingsStore';
import type { ThemePreference } from '@/shared/types/flow';

export function SettingsScreen() {
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();

  const permissions = useRecorderStore((s) => s.permissions);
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

  const themes: { key: ThemePreference; label: string }[] = [
    { key: 'dark', label: 'Dark' },
    { key: 'light', label: 'Light' },
    { key: 'system', label: 'System' },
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
          <Text className="text-[16px] font-bold text-ink">Appearance</Text>
          <View className="flex-row gap-2">
            {themes.map((t) => {
              const active = themePreference === t.key;
              const iconColor = active ? tokens.onAccent : tokens.inkSecondary;
              return (
                <Pressable
                  key={t.key}
                  onPress={() => setThemePreference(t.key)}
                  className={`flex-1 h-11 rounded-full flex-row items-center justify-center gap-1.5 ${
                    active ? 'bg-accent' : 'bg-well'
                  }`}
                >
                  {t.key === 'dark' ? (
                    <Moon size={15} color={iconColor} />
                  ) : t.key === 'light' ? (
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
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <DefaultsFormCard
          initialValues={{
            defaultSpeedMultiplier,
            defaultCountdownSeconds,
            showTouchMarkers,
            hapticsEnabled,
            minimizeOnRecord,
          }}
          onSave={(values) => {
            updateDefaults(values);
            setSavedNotice(true);
            setTimeout(() => setSavedNotice(false), 2000);
          }}
        />

        {savedNotice ? (
          <Text className="text-[13px] font-semibold text-accent-ink text-center">
            Defaults saved
          </Text>
        ) : null}
      </ScrollView>

      <EdgeFadeShadows />
      <FloatingHeader title="Settings" />
    </View>
  );
}
