import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

interface ChipProps {
  label: string;
  selected?: boolean;
  onPress: () => void;
  leftIcon?: React.ReactNode;
}

export function Chip({
  label,
  selected = false,
  onPress,
  leftIcon,
}: ChipProps) {
  const handlePress = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={handlePress}
      className={`h-9 px-4 rounded-full flex-row items-center justify-center gap-1.5 ${
        selected
          ? 'bg-accent'
          : 'bg-card border border-border-subtle active:opacity-80'
      }`}
    >
      {leftIcon ? <View>{leftIcon}</View> : null}
      <Text
        className={`text-[13px] ${
          selected
            ? 'font-semibold text-on-accent'
            : 'font-medium text-ink-secondary'
        }`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
