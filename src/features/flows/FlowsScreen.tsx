import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Layers, Plus } from 'lucide-react-native';
import React, { useCallback, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { FlowGridCard } from '@/features/flows/components/FlowGridCard';
import { FlowListRow } from '@/features/flows/components/FlowListRow';
import { FlowOptionsSheet } from '@/features/flows/components/FlowOptionsSheet';
import { FlowsToolbar } from '@/features/flows/components/FlowsToolbar';
import { ImportFlowSheet } from '@/features/flows/components/ImportFlowSheet';
import { TaskQueueSheet } from '@/features/flows/components/TaskQueueSheet';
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
  const { t, isRTL } = useAppI18n();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';

  const flows = useFlowStore((s) => s.flows);
  const deleteFlow = useFlowStore((s) => s.deleteFlow);
  const duplicateFlow = useFlowStore((s) => s.duplicateFlow);
  const importFlowFromJson = useFlowStore((s) => s.importFlowFromJson);
  const playback = useRecorderStore((s) => s.playback);
  const openRecorder = useRecorderStore((s) => s.openRecorder);

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [selectedFlow, setSelectedFlow] = useState<AutomationFlow | null>(null);

  const optionsSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);
  const queueSheetRef = useRef<BottomSheetModal>(null);
  const importSheetRef = useRef<BottomSheetModal>(null);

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

  return (
    <View className="flex-1 bg-canvas">
      {flows.length === 0 ? (
        <View
          className="flex-1 px-4"
          style={{
            paddingTop: topOffset,
            paddingBottom: bottomOffset,
          }}
        >
          <EmptyState
            icon={<Layers size={40} color={tokens.accentInk} strokeWidth={1.8} />}
            title={t('flows.emptyTitle')}
            description={t('flows.emptySubtitle')}
            actionLabel={t('flows.startRecording')}
            actionIcon={<Plus size={18} color={tokens.onAccent} />}
            onAction={openRecorder}
          />
        </View>
      ) : viewMode === 'grid' ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: topOffset,
            paddingBottom: bottomOffset,
            paddingHorizontal: 10,
          }}
        >
          <View className={`${rowDir} flex-wrap`}>
            {flows.map((item) => {
              const isPlaying =
                playback.flowId === item.id && playback.status !== 'idle';
              return (
                <View key={item.id} className="w-1/2">
                  <FlowGridCard
                    flow={item}
                    isPlaying={isPlaying}
                    onPress={() =>
                      router.push({ pathname: '/flow/[id]', params: { id: item.id } })
                    }
                    onLongPress={() => openOptions(item)}
                    onPlayPress={() => handlePlay(item)}
                  />
                </View>
              );
            })}
          </View>
        </ScrollView>
      ) : (
        <FlashList
          data={flows}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: topOffset,
            paddingBottom: bottomOffset,
            paddingHorizontal: 16,
          }}
          renderItem={({ item }) => {
            const isPlaying =
              playback.flowId === item.id && playback.status !== 'idle';
            return (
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
        />
      )}

      <EdgeFadeShadows />

      <FloatingHeader
        title={t('flows.title')}
        rightSlot={
          <FlowsToolbar
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            canRunQueue={flows.length >= 2}
            onOpenQueue={() => queueSheetRef.current?.present()}
            onOpenImport={() => importSheetRef.current?.present()}
          />
        }
      />

      <FlowOptionsSheet
        sheetRef={optionsSheetRef}
        flow={selectedFlow}
        onReplay={handlePlay}
        onDuplicate={(f) => duplicateFlow(f.id)}
        onExport={(f) => void automationEngine.shareFlowScript(f)}
        onRequestDelete={(f) => {
          setSelectedFlow(f);
          setTimeout(() => deleteSheetRef.current?.present(), 180);
        }}
      />

      <TaskQueueSheet
        sheetRef={queueSheetRef}
        flows={flows}
        onRunQueue={(selected) => void automationEngine.playFlowQueue(selected)}
      />

      <ImportFlowSheet
        sheetRef={importSheetRef}
        onImport={(rawJson) => Boolean(importFlowFromJson(rawJson))}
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
            void automationEngine.syncAppTriggers();
            setSelectedFlow(null);
          }}
        />
      ) : null}
    </View>
  );
}
