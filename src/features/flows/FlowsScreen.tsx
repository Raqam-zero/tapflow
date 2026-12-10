import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import { Layers, Plus } from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import Sortable, { type SortableGridRenderItem } from 'react-native-sortables';
import { FlowGridCard } from '@/features/flows/components/FlowGridCard';
import { FlowListRow } from '@/features/flows/components/FlowListRow';
import { FlowOptionsSheet } from '@/features/flows/components/FlowOptionsSheet';
import { FlowsToolbar } from '@/features/flows/components/FlowsToolbar';
import { ConfirmDeleteSheet } from '@/shared/components/ConfirmDeleteSheet';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import { EmptyState } from '@/shared/components/EmptyState';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { useFloatingFooterOffset } from '@/shared/components/FloatingTabBar';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { automationEngine } from '@/shared/services/automationEngine';
import { useFlowStore } from '@/shared/store/useFlowStore';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import type { AutomationFlow } from '@/shared/types/flow';

export function FlowsScreen() {
  const tokens = useDesignTokens();
  const { t } = useAppI18n();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const flows = useFlowStore((s) => s.flows);
  const deleteFlow = useFlowStore((s) => s.deleteFlow);
  const duplicateFlow = useFlowStore((s) => s.duplicateFlow);
  const reorderFlows = useFlowStore((s) => s.reorderFlows);
  const playback = useRecorderStore((s) => s.playback);
  const openRecorder = useRecorderStore((s) => s.openRecorder);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedFlow, setSelectedFlow] = useState<AutomationFlow | null>(null);

  const optionsSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);

  const handlePlay = useCallback(
    (flow: AutomationFlow) => {
      if (playback.flowId === flow.id && playback.status !== 'idle') {
        void automationEngine.stopPlayback();
        return;
      }
      router.push({ pathname: '/flow/[id]', params: { id: flow.id, autoplay: '1' } });
    },
    [playback.flowId, playback.status]
  );

  const openOptions = useCallback((flow: AutomationFlow) => {
    setSelectedFlow(flow);
    optionsSheetRef.current?.present();
  }, []);

  const renderFlowItem = useCallback<SortableGridRenderItem<AutomationFlow>>(
    ({ item }) => {
      const isPlaying =
        playback.flowId === item.id && playback.status !== 'idle';
      return viewMode === 'grid' ? (
        <FlowGridCard
          flow={item}
          isPlaying={isPlaying}
          sortable
          onPress={() =>
            router.push({ pathname: '/flow/[id]', params: { id: item.id } })
          }
          onMorePress={() => openOptions(item)}
          onPlayPress={() => handlePlay(item)}
        />
      ) : (
        <FlowListRow
          flow={item}
          isPlaying={isPlaying}
          sortable
          onPress={() =>
            router.push({ pathname: '/flow/[id]', params: { id: item.id } })
          }
          onPlayPress={() => handlePlay(item)}
          onMorePress={() => openOptions(item)}
        />
      );
    },
    [handlePlay, openOptions, playback.flowId, playback.status, viewMode]
  );

  return (
    <View className="flex-1 bg-canvas">
      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: topOffset,
          paddingBottom: bottomOffset,
          paddingHorizontal: 16,
        }}
      >
        {flows.length === 0 ? (
          <EmptyState
            icon={<Layers size={40} color={tokens.accentInk} strokeWidth={1.8} />}
            title={t('flows.emptyTitle')}
            description={t('flows.emptySubtitle')}
            actionLabel={t('flows.startRecording')}
            actionIcon={<Plus size={18} color={tokens.onAccent} />}
            onAction={openRecorder}
          />
        ) : (
          <Sortable.Grid
            key={viewMode}
            columns={viewMode === 'grid' ? 2 : 1}
            rowGap={viewMode === 'grid' ? 12 : 10}
            columnGap={viewMode === 'grid' ? 12 : 0}
            data={flows}
            keyExtractor={(item) => item.id}
            renderItem={renderFlowItem}
            scrollableRef={scrollRef}
            hapticsEnabled
            activeItemScale={1.03}
            onDragEnd={({ data }) => reorderFlows(data)}
          />
        )}
      </Animated.ScrollView>

      <EdgeFadeShadows />

      <FloatingHeader
        title={t('flows.title')}
        rightSlot={
          <FlowsToolbar viewMode={viewMode} onViewModeChange={setViewMode} />
        }
      />

      <FlowOptionsSheet
        sheetRef={optionsSheetRef}
        flow={selectedFlow}
        onReplay={handlePlay}
        onDuplicate={(f) => duplicateFlow(f.id)}
        onRequestDelete={(f) => {
          setSelectedFlow(f);
          setTimeout(() => deleteSheetRef.current?.present(), 180);
        }}
      />

      {selectedFlow ? (
        <ConfirmDeleteSheet
          sheetRef={deleteSheetRef}
          title={t('flows.deleteTitle')}
          description={t('flows.deleteDesc', {
            name: selectedFlow.name,
            count: selectedFlow.actions.length,
          })}
          confirmLabel={t('flows.deleteConfirm')}
          onConfirm={() => {
            deleteFlow(selectedFlow.id);
            setSelectedFlow(null);
          }}
        />
      ) : null}
    </View>
  );
}
