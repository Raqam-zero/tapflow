import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react-native';
import React from 'react';
import { Platform, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';

interface FloatingHeaderProps {
  title: string;
  subtitle?: string;
  floating?: boolean;
  leftAction?: 'back' | 'close';
  onLeftPress?: () => void;
  onConfirmPress?: () => void;
  confirmDisabled?: boolean;
  rightSlot?: React.ReactNode;
}

export const HEADER_HEIGHT = 56;

function getSafeTop(insetTop: number): number {
  const androidBar = Platform.OS === 'android' ? (StatusBar.currentHeight ?? 0) : 0;
  return Math.max(insetTop, androidBar);
}

export function useFloatingHeaderOffset(): number {
  const insets = useSafeAreaInsets();
  return getSafeTop(insets.top) + HEADER_HEIGHT + 16;
}

// Borderless header matching the reference screenshot; switches between floating overlay and normal flow.
export function FloatingHeader({
  title,
  subtitle,
  floating = true,
  leftAction,
  onLeftPress,
  onConfirmPress,
  confirmDisabled = false,
  rightSlot,
}: FloatingHeaderProps) {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const { isRTL } = useAppI18n();

  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const content = (
    <View
      className={`${rowDir} items-center justify-between px-4`}
      style={styles.bar}
    >
      <View className={`${rowDir} items-center gap-3 flex-1`}>
        {leftAction ? (
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel={leftAction === 'close' ? 'Close' : 'Back'}
            onPress={onLeftPress}
            hitSlop={8}
            scaleTo={0.92}
            className="w-10 h-10 rounded-full bg-well items-center justify-center"
          >
            {leftAction === 'close' ? (
              <X size={18} color={tokens.ink} />
            ) : isRTL ? (
              <ArrowRight size={18} color={tokens.ink} />
            ) : (
              <ArrowLeft size={18} color={tokens.ink} />
            )}
          </ScalePressable>
        ) : null}

        <View className="flex-1">
          <Text
            numberOfLines={1}
            className={`text-[22px] font-bold text-ink ${textAlign}`}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              className={`text-[12px] font-sans text-ink-muted ${textAlign}`}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      <View className={`${rowDir} items-center gap-2`}>
        {rightSlot}

        {onConfirmPress ? (
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Confirm"
            disabled={confirmDisabled}
            onPress={onConfirmPress}
            hitSlop={8}
            scaleTo={0.92}
            className={`w-10 h-10 rounded-full items-center justify-center ${
              confirmDisabled ? 'bg-well opacity-45' : 'bg-accent'
            }`}
          >
            <Check
              size={18}
              color={confirmDisabled ? tokens.inkMuted : tokens.onAccent}
              strokeWidth={2.6}
            />
          </ScalePressable>
        ) : null}
      </View>
    </View>
  );

  const safeTop = getSafeTop(insets.top);

  if (!floating) {
    return (
      <View style={{ paddingTop: safeTop + 8, paddingBottom: 8 }}>
        {content}
      </View>
    );
  }

  return (
    <View
      pointerEvents="box-none"
      style={[styles.floatingWrapper, { top: safeTop + 6 }]}
    >
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  floatingWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 30,
  },
  bar: {
    height: HEADER_HEIGHT,
  },
});
