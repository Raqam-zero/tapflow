import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import React, { useRef } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RunHistoryRow } from '@/features/runs/components/RunHistoryRow';
import { ConfirmDeleteSheet } from '@/shared/components/ConfirmDeleteSheet';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { useFlowStore } from '@/shared/store/useFlowStore';

export function RunsScreen() {
  const tokens = useDesignTokens();
  const { t } = useAppI18n();
  const insets = useSafeAreaInsets();
  const topOffset = useFloatingHeaderOffset();
  const clearSheetRef = useRef<BottomSheetModal>(null);

  const runs = useFlowStore((s) => s.runs);
  const clearRuns = useFlowStore((s) => s.clearRuns);

  return (
    <View className="flex-1 bg-canvas">
      <FlashList
        data={runs}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: Math.max(insets.bottom, 16) + 24,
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
        ListEmptyComponent={
          <View className="bg-card border border-border-subtle rounded-[24px] p-6 items-center mt-4">
            <Text className="text-[16px] font-bold text-ink">
              {t('runs.emptyTitle')}
            </Text>
            <Text className="text-[13px] font-sans text-ink-secondary text-center mt-1">
              {t('runs.emptySubtitle')}
            </Text>
          </View>
        }
      />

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
              className="w-10 h-10 rounded-full bg-well border border-border-subtle items-center justify-center"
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
