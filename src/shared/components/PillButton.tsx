import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

type PillVariant = 'primary' | 'danger' | 'secondary' | 'ghost';

interface PillButtonProps {
  label: string;
  onPress: () => void;
  variant?: PillVariant;
  leftIcon?: React.ReactNode;
  disabled?: boolean;
  compact?: boolean;
  fullWidth?: boolean;
}

export function PillButton({
  label,
  onPress,
  variant = 'primary',
  leftIcon,
  disabled = false,
  compact = false,
  fullWidth = true,
}: PillButtonProps) {
  const handlePress = () => {
    if (disabled) return;
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onPress();
  };

  const bgClass =
    variant === 'primary'
      ? 'bg-accent active:bg-accent-pressed'
      : variant === 'danger'
        ? 'bg-danger active:opacity-85'
        : variant === 'secondary'
          ? 'bg-card border border-border-subtle active:opacity-80'
          : 'bg-transparent active:opacity-70';

  const textClass =
    variant === 'primary'
      ? 'text-on-accent'
      : variant === 'danger'
        ? 'text-on-danger'
        : variant === 'secondary'
          ? 'text-ink'
          : 'text-ink-secondary';

  const heightClass =
    variant === 'ghost' ? 'h-11' : compact ? 'h-10 px-4' : 'h-[52px] px-5';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={handlePress}
      className={`rounded-full flex-row items-center justify-center gap-2 ${heightClass} ${
        fullWidth ? 'w-full' : ''
      } ${bgClass} ${disabled ? 'opacity-45' : ''}`}
    >
      {leftIcon ? <View>{leftIcon}</View> : null}
      <Text className={`text-[15px] font-semibold ${textClass}`}>{label}</Text>
    </Pressable>
  );
}
