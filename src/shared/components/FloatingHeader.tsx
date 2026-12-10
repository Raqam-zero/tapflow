import { ArrowLeft, Check, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDesignTokens } from '@/shared/constants/theme';

interface FloatingHeaderProps {
  title: string;
  subtitle?: string;
  leftAction?: 'back' | 'close';
  onLeftPress?: () => void;
  onConfirmPress?: () => void;
  confirmDisabled?: boolean;
  rightSlot?: React.ReactNode;
}

export const FLOATING_HEADER_HEIGHT = 58;

export function useFloatingHeaderOffset(): number {
  const insets = useSafeAreaInsets();
  return insets.top + FLOATING_HEADER_HEIGHT + 22;
}

export function FloatingHeader({
  title,
  subtitle,
  leftAction,
  onLeftPress,
  onConfirmPress,
  confirmDisabled = false,
  rightSlot,
}: FloatingHeaderProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { top: insets.top + 8 }]}
    >
      <View
        className="flex-row items-center justify-between px-3.5 rounded-full border border-floating-border bg-floating"
        style={[styles.bar, tokens.isDark ? styles.darkShadow : styles.lightShadow]}
      >
        <View className="flex-row items-center gap-3 flex-1 mr-2">
          {leftAction ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={leftAction === 'close' ? 'Close' : 'Back'}
              onPress={onLeftPress}
              hitSlop={8}
              className="w-10 h-10 rounded-full bg-well items-center justify-center active:opacity-75"
            >
              {leftAction === 'close' ? (
                <X size={18} color={tokens.ink} />
              ) : (
                <ArrowLeft size={18} color={tokens.ink} />
              )}
            </Pressable>
          ) : null}

          <View className="flex-1">
            <Text
              numberOfLines={1}
              className="text-[19px] font-bold text-ink tracking-tight"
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
          </View>
        </View>

        <View className="flex-row items-center gap-2">
          {rightSlot}

          {onConfirmPress ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Confirm"
              disabled={confirmDisabled}
              onPress={onConfirmPress}
              hitSlop={8}
              className={`w-10 h-10 rounded-full items-center justify-center active:opacity-80 ${
                confirmDisabled ? 'bg-well opacity-45' : 'bg-accent'
              }`}
            >
              <Check
                size={18}
                color={confirmDisabled ? tokens.inkMuted : tokens.onAccent}
                strokeWidth={2.6}
              />
            </Pressable>
          ) : null}
        </View>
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
    shadowRadius: 18,
    elevation: 6,
  },
  darkShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.48,
    shadowRadius: 18,
    elevation: 8,
  },
});
