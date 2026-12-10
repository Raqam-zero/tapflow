import * as Haptics from 'expo-haptics';
import { LayoutGrid, List } from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useDesignTokens } from '@/constants/theme';

interface ViewSwitcherProps {
  mode: 'list' | 'grid';
  onChange: (mode: 'list' | 'grid') => void;
}

/**
 * 72x36px pill track with 30px circular electric-lime thumb (design.md 6.7).
 */
export function ViewSwitcher({ mode, onChange }: ViewSwitcherProps) {
  const tokens = useDesignTokens();

  const handleSelect = (next: 'list' | 'grid') => {
    if (next === mode) return;
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    onChange(next);
  };

  return (
    <View className="w-[72px] h-9 rounded-full bg-well p-[3px] flex-row items-center justify-between border border-border-subtle">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="List view"
        onPress={() => handleSelect('list')}
        className={`w-[30px] h-[30px] rounded-full items-center justify-center ${
          mode === 'list' ? 'bg-accent' : ''
        }`}
      >
        <List
          size={15}
          color={mode === 'list' ? tokens.onAccent : tokens.inkMuted}
          strokeWidth={2.2}
        />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Grid view"
        onPress={() => handleSelect('grid')}
        className={`w-[30px] h-[30px] rounded-full items-center justify-center ${
          mode === 'grid' ? 'bg-accent' : ''
        }`}
      >
        <LayoutGrid
          size={15}
          color={mode === 'grid' ? tokens.onAccent : tokens.inkMuted}
          strokeWidth={2.2}
        />
      </Pressable>
    </View>
  );
}
