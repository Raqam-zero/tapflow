import * as Haptics from 'expo-haptics';
import { ArrowUpDown, LayoutGrid, List } from 'lucide-react-native';
import React from 'react';
import { Platform, View } from 'react-native';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';

export type SortOrder = 'recent' | 'runs' | 'name';

interface FlowsToolbarProps {
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  sortOrder: SortOrder;
  onCycleSort: () => void;
}

// Pill grid/list toggle + circular sort button matching the reference top bar controls.
export function FlowsToolbar({
  viewMode,
  onViewModeChange,
  sortOrder,
  onCycleSort,
}: FlowsToolbarProps) {
  const tokens = useDesignTokens();

  const switchMode = (next: 'grid' | 'list') => {
    if (next === viewMode) return;
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    onViewModeChange(next);
  };

  return (
    <View className="flex-row items-center gap-2">
      <ScalePressable
        accessibilityRole="button"
        accessibilityLabel={`Sort recordings (current: ${sortOrder})`}
        onPress={() => {
          if (Platform.OS !== 'web') {
            void Haptics.selectionAsync();
          }
          onCycleSort();
        }}
        hitSlop={6}
        scaleTo={0.92}
        className="w-10 h-10 rounded-full bg-well border border-border-subtle items-center justify-center"
      >
        <ArrowUpDown size={17} color={tokens.ink} strokeWidth={2} />
      </ScalePressable>

      <View className="h-10 rounded-full bg-well border border-border-subtle p-1 flex-row items-center gap-0.5">
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel="Grid view"
          onPress={() => switchMode('grid')}
          scaleTo={0.92}
          className={`w-10 h-8 rounded-full items-center justify-center ${
            viewMode === 'grid' ? 'bg-accent' : ''
          }`}
        >
          <LayoutGrid
            size={17}
            color={viewMode === 'grid' ? tokens.onAccent : tokens.inkMuted}
            strokeWidth={2.2}
          />
        </ScalePressable>

        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel="List view"
          onPress={() => switchMode('list')}
          scaleTo={0.92}
          className={`w-10 h-8 rounded-full items-center justify-center ${
            viewMode === 'list' ? 'bg-accent' : ''
          }`}
        >
          <List
            size={17}
            color={viewMode === 'list' ? tokens.onAccent : tokens.inkMuted}
            strokeWidth={2.2}
          />
        </ScalePressable>
      </View>
    </View>
  );
}
