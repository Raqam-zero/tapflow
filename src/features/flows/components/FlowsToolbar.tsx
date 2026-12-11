import * as Haptics from 'expo-haptics';
import { Download, LayoutGrid, List, ListOrdered } from 'lucide-react-native';
import React from 'react';
import { Platform, View } from 'react-native';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';

interface FlowsToolbarProps {
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  onOpenQueue?: () => void;
  onOpenImport?: () => void;
  canRunQueue?: boolean;
}

export function FlowsToolbar({
  viewMode,
  onViewModeChange,
  onOpenQueue,
  onOpenImport,
  canRunQueue = false,
}: FlowsToolbarProps) {
  const tokens = useDesignTokens();
  const { t } = useAppI18n();

  const switchMode = (next: 'grid' | 'list') => {
    if (next === viewMode) return;
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    onViewModeChange(next);
  };

  return (
    <View className="flex-row items-center gap-1.5">
      {canRunQueue && onOpenQueue ? (
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel={t('flows.taskQueue')}
          onPress={onOpenQueue}
          scaleTo={0.92}
          className="w-10 h-10 rounded-full bg-well items-center justify-center"
        >
          <ListOrdered size={17} color={tokens.ink} strokeWidth={2.2} />
        </ScalePressable>
      ) : null}

      {onOpenImport ? (
        <ScalePressable
          accessibilityRole="button"
          accessibilityLabel={t('flows.importScript')}
          onPress={onOpenImport}
          scaleTo={0.92}
          className="w-10 h-10 rounded-full bg-well items-center justify-center"
        >
          <Download size={17} color={tokens.ink} strokeWidth={2.2} />
        </ScalePressable>
      ) : null}

      <View className="h-10 rounded-full bg-well p-1 flex-row items-center gap-0.5">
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
