import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  Check,
  Moon,
  ShieldAlert,
  ShieldCheck,
  Sun,
  X,
  Zap,
} from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTokens } from '@/constants/theme';
import { useRecorderStore } from '@/store/useRecorderStore';
import { useSettingsStore } from '@/store/useSettingsStore';

interface FloatingHeaderProps {
  variant?: 'dashboard' | 'subscreen';
  title?: string;
  subtitle?: string;
  leftIcon?: 'back' | 'close';
  onLeftPress?: () => void;
  onConfirmPress?: () => void;
  confirmDisabled?: boolean;
  onPermissionsPress?: () => void;
  rightSlot?: React.ReactNode;
  centerSlot?: React.ReactNode;
}

export const FLOATING_HEADER_HEIGHT = 60;

export function useFloatingHeaderOffset(): number {
  const insets = useSafeAreaInsets();
  return insets.top + FLOATING_HEADER_HEIGHT + 24;
}

export function FloatingHeader({
  variant = 'dashboard',
  title = 'TapFlow',
  subtitle,
  leftIcon = 'back',
  onLeftPress,
  onConfirmPress,
  confirmDisabled = false,
  onPermissionsPress,
  rightSlot,
  centerSlot,
}: FloatingHeaderProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const permissions = useRecorderStore((s) => s.permissions);
  const recordingState = useRecorderStore((s) => s.recordingState);
  const playbackStatus = useRecorderStore((s) => s.playback.status);
  const themePreference = useSettingsStore((s) => s.themePreference);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);

  const isNativeReady =
    permissions.isNativeAvailable &&
    permissions.accessibilityEnabled &&
    permissions.overlayEnabled;

  const handleToggleTheme = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    const next = tokens.isDark ? 'light' : 'dark';
    setThemePreference(next);
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        { top: insets.top + 8 },
      ]}
    >
      <View
        className="flex-row items-center justify-between px-3 rounded-full border border-floating-border bg-floating"
        style={[
          styles.bar,
          !tokens.isDark && styles.lightShadow,
          tokens.isDark && styles.darkShadow,
        ]}
      >
        {variant === 'dashboard' ? (
          <>
            <View className="flex-row items-center gap-2.5 flex-1">
              <View className="w-9 h-9 rounded-full bg-accent items-center justify-center">
                <Zap size={18} color={tokens.onAccent} fill={tokens.onAccent} />
              </View>
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <Text
                    numberOfLines={1}
                    className="text-[16px] font-bold text-ink tracking-tight"
                  >
                    {title}
                  </Text>
                  {recordingState !== 'idle' ? (
                    <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-danger-tint">
                      <View className="w-1.5 h-1.5 rounded-full bg-danger" />
                      <Text className="text-[10px] font-semibold text-danger uppercase">
                        REC
                      </Text>
                    </View>
                  ) : playbackStatus === 'playing' ? (
                    <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-full bg-accent-tint">
                      <View className="w-1.5 h-1.5 rounded-full bg-accent-stroke" />
                      <Text className="text-[10px] font-semibold text-accent-ink uppercase">
                        LIVE
                      </Text>
                    </View>
                  ) : null}
                </View>
                {subtitle ? (
                  <Text
                    numberOfLines={1}
                    className="text-[11px] font-sans text-ink-muted"
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>
            </View>

            <View className="flex-row items-center gap-1.5">
              {rightSlot}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Switch theme (current ${themePreference})`}
                onPress={handleToggleTheme}
                hitSlop={6}
                className="w-10 h-10 rounded-full bg-well items-center justify-center active:opacity-75"
              >
                {tokens.isDark ? (
                  <Sun size={18} color={tokens.accentInk} />
                ) : (
                  <Moon size={18} color={tokens.ink} />
                )}
              </Pressable>

              {onPermissionsPress ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Automation engine status"
                  onPress={onPermissionsPress}
                  hitSlop={6}
                  className="w-10 h-10 rounded-full bg-well items-center justify-center active:opacity-75"
                >
                  {isNativeReady ? (
                    <ShieldCheck size={18} color={tokens.success} />
                  ) : (
                    <ShieldAlert size={18} color={tokens.ink} />
                  )}
                  {!isNativeReady ? (
                    <View className="w-2 h-2 rounded-full bg-danger absolute top-2 right-2" />
                  ) : null}
                </Pressable>
              ) : null}
            </View>
          </>
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={leftIcon === 'close' ? 'Close' : 'Go back'}
              onPress={onLeftPress}
              hitSlop={8}
              className="w-10 h-10 rounded-full bg-well items-center justify-center active:opacity-75"
            >
              {leftIcon === 'close' ? (
                <X size={18} color={tokens.ink} />
              ) : (
                <ArrowLeft size={18} color={tokens.ink} />
              )}
            </Pressable>

            <View className="flex-1 mx-3 items-center justify-center">
              {centerSlot ? (
                centerSlot
              ) : (
                <>
                  <Text
                    numberOfLines={1}
                    className="text-[16px] font-bold text-ink tracking-tight"
                  >
                    {title}
                  </Text>
                  {subtitle ? (
                    <Text
                      numberOfLines={1}
                      className="text-[11px] font-sans text-ink-muted"
                    >
                      {subtitle}
                    </Text>
                  ) : null}
                </>
              )}
            </View>

            {onConfirmPress ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Confirm"
                disabled={confirmDisabled}
                onPress={onConfirmPress}
                hitSlop={8}
                className={`w-10 h-10 rounded-full items-center justify-center active:opacity-80 ${
                  confirmDisabled ? 'bg-well opacity-50' : 'bg-accent'
                }`}
              >
                <Check
                  size={18}
                  color={confirmDisabled ? tokens.inkMuted : tokens.onAccent}
                  strokeWidth={2.6}
                />
              </Pressable>
            ) : rightSlot ? (
              rightSlot
            ) : (
              <View className="w-10 h-10" />
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
  },
  bar: {
    height: FLOATING_HEADER_HEIGHT,
  },
  lightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 6,
  },
  darkShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 8,
  },
});
