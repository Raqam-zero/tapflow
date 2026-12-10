import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';

interface SelectableOptionCardProps {
  title: string;
  subtitle: string;
  selected: boolean;
  onPress: () => void;
  icon: (selected: boolean) => React.ReactNode;
}

/**
 * Selectable option card from design.md 6.5: outlined in unselected state,
 * solid Electric Lime (#C7FF00) fill with dark ink in selected state.
 */
export function SelectableOptionCard({
  title,
  subtitle,
  selected,
  onPress,
  icon,
}: SelectableOptionCardProps) {
  const handlePress = () => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={handlePress}
      className={`rounded-[16px] p-4 flex-row items-center gap-3.5 active:opacity-90 ${
        selected
          ? 'bg-accent'
          : 'bg-card-outlined border border-border-strong'
      }`}
    >
      <View className="w-9 h-9 rounded-full items-center justify-center bg-black/5">
        {icon(selected)}
      </View>

      <View className="flex-1">
        <Text
          className={`text-[15px] font-semibold leading-5 ${
            selected ? 'text-on-accent' : 'text-ink'
          }`}
        >
          {title}
        </Text>
        <Text
          className={`text-[12px] font-sans leading-4 mt-0.5 ${
            selected ? 'text-on-accent-muted' : 'text-ink-secondary'
          }`}
        >
          {subtitle}
        </Text>
      </View>
    </Pressable>
  );
}
