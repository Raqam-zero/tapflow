import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { FlowGridCard } from '@/features/flows/components/FlowGridCard';
import { FlowListRow } from '@/features/flows/components/FlowListRow';
import { FlowOptionsSheet } from '@/features/flows/components/FlowOptionsSheet';
import {
  FlowsToolbar,
  type SortOrder,
} from '@/features/flows/components/FlowsToolbar';
import { ConfirmDeleteSheet } from '@/shared/components/ConfirmDeleteSheet';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { useFloatingFooterOffset } from '@/shared/components/FloatingTabBar';
import { PillButton } from '@/shared/components/PillButton';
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

  const flows = useFlowStore((s) => s.flows);
  const deleteFlow = useFlowStore((s) => s.deleteFlow);
  const duplicateFlow = useFlowStore((s) => s.duplicateFlow);
  const playback = useRecorderStore((s) => s.playback);
  const openRecorder = useRecorderStore((s) => s.openRecorder);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortOrder, setSortOrder] = useState<SortOrder>('recent');
  const [selectedFlow, setSelectedFlow] = useState<AutomationFlow | null>(null);

  const optionsSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);

  const sortedFlows = useMemo(() => {
    const copy = [...flows];
    if (sortOrder === 'runs') {
      return copy.sort((a, b) => b.runCount - a.runCount);
    }
    if (sortOrder === 'name') {
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    }
    return copy.sort((a, b) => b.updatedAt - a.updatedAt);
  }, [flows, sortOrder]);

  const cycleSort = () => {
    setSortOrder((prev) =>
      prev === 'recent' ? 'runs' : prev === 'runs' ? 'name' : 'recent'
    );
  };

  const handlePlay = (flow: AutomationFlow) => {
    if (playback.flowId === flow.id && playback.status !== 'idle') {
      void automationEngine.stopPlayback();
      return;
    }
    router.push({ pathname: '/flow/[id]', params: { id: flow.id, autoplay: '1' } });
  };

  const openOptions = (flow: AutomationFlow) => {
    setSelectedFlow(flow);
    optionsSheetRef.current?.present();
  };

  return (
    <View className="flex-1 bg-canvas">
      <FlashList
        key={viewMode}
        data={sortedFlows}
        numColumns={viewMode === 'grid' ? 2 : 1}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: bottomOffset,
          paddingHorizontal: viewMode === 'grid' ? 10 : 16,
        }}
        renderItem={({ item }) => {
          const isPlaying =
            playback.flowId === item.id && playback.status !== 'idle';
          return viewMode === 'grid' ? (
            <FlowGridCard
              flow={item}
              isPlaying={isPlaying}
              onPress={() =>
                router.push({ pathname: '/flow/[id]', params: { id: item.id } })
              }
              onLongPress={() => openOptions(item)}
              onPlayPress={() => handlePlay(item)}
            />
          ) : (
            <FlowListRow
              flow={item}
              isPlaying={isPlaying}
              onPress={() =>
                router.push({ pathname: '/flow/[id]', params: { id: item.id } })
              }
              onPlayPress={() => handlePlay(item)}
              onMorePress={() => openOptions(item)}
            />
          );
        }}
        ListEmptyComponent={
          <View className="bg-card border border-border-subtle rounded-[24px] p-6 items-center mt-4 mx-1.5">
            <Text className="text-[16px] font-bold text-ink">
              {t('flows.emptyTitle')}
            </Text>
            <Text className="text-[13px] font-sans text-ink-secondary text-center mt-1 mb-5">
              {t('flows.emptySubtitle')}
            </Text>
            <PillButton
              label={t('flows.startRecording')}
              variant="primary"
              fullWidth={false}
              compact
              leftIcon={<Plus size={16} color={tokens.onAccent} />}
              onPress={openRecorder}
            />
          </View>
        }
      />

      <EdgeFadeShadows />

      <FloatingHeader
        title={t('flows.title')}
        rightSlot={
          <FlowsToolbar
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            sortOrder={sortOrder}
            onCycleSort={cycleSort}
          />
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
