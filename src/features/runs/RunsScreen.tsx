import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { History, Layers, Plus, Trash2 } from 'lucide-react-native';
import React, { useRef } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RunHistoryRow } from '@/features/runs/components/RunHistoryRow';
import { ConfirmDeleteSheet } from '@/shared/components/ConfirmDeleteSheet';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import { EmptyState } from '@/shared/components/EmptyState';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { useFlowStore } from '@/shared/store/useFlowStore';
import { useRecorderStore } from '@/shared/store/useRecorderStore';

export function RunsScreen() {
  const tokens = useDesignTokens();
  const { t } = useAppI18n();
  const insets = useSafeAreaInsets();
  const topOffset = useFloatingHeaderOffset();
  const clearSheetRef = useRef<BottomSheetModal>(null);

  const flows = useFlowStore((s) => s.flows);
  const runs = useFlowStore((s) => s.runs);
  const clearRuns = useFlowStore((s) => s.clearRuns);
  const openRecorder = useRecorderStore((s) => s.openRecorder);

  return (
    <View className="flex-1 bg-canvas">
      {runs.length === 0 ? (
        <View
          className="flex-1 px-4"
          style={{
            paddingTop: topOffset,
            paddingBottom: Math.max(insets.bottom, 16) + 24,
          }}
        >
          <EmptyState
            icon={<History size={40} color={tokens.accentInk} strokeWidth={1.8} />}
            title={t('runs.emptyTitle')}
            description={t('runs.emptySubtitle')}
            actionLabel={
              flows.length > 0 ? t('detail.backToFlows') : t('flows.startRecording')
            }
            actionIcon={
              flows.length > 0 ? (
                <Layers size={17} color={tokens.onAccent} />
              ) : (
                <Plus size={18} color={tokens.onAccent} />
              )
            }
            onAction={() => {
              if (flows.length > 0) {
                router.replace('/(tabs)/flows');
              } else {
                openRecorder();
              }
            }}
          />
        </View>
      ) : (
        <FlashList
          data={runs}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingTop: topOffset,
            paddingBottom: Math.max(insets.bottom, 16) + 110,
            paddingHorizontal: 16,
          }}
          renderItem={({ item }) => (
            <RunHistoryRow
              run={item}
              onPress={() =>
                router.push({ pathname: '/flow/[id]', params: { id: item.flowId } })
              }
              onRerun={() =>
                router.push({
                  pathname: '/flow/[id]',
                  params: { id: item.flowId, autoplay: '1' },
                })
              }
            />
          )}
        />
      )}

      <EdgeFadeShadows />

      <FloatingHeader
        title={t('runs.title')}
        leftAction="back"
        onLeftPress={() => router.back()}
        rightSlot={
          runs.length > 0 ? (
            <ScalePressable
              accessibilityLabel={t('runs.clearConfirm')}
              onPress={() => clearSheetRef.current?.present()}
              scaleTo={0.92}
              className="w-10 h-10 rounded-full bg-well items-center justify-center"
            >
              <Trash2 size={17} color={tokens.inkSecondary} />
            </ScalePressable>
          ) : undefined
        }
      />

      <ConfirmDeleteSheet
        sheetRef={clearSheetRef}
        title={t('runs.clearTitle')}
        description={t('runs.clearDesc')}
        confirmLabel={t('runs.clearConfirm')}
        onConfirm={clearRuns}
      />
    </View>
  );
}
