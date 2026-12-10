import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { Trash2 } from 'lucide-react-native';
import React, { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
import { RunHistoryRow } from '@/features/runs/components/RunHistoryRow';
import { ConfirmDeleteSheet } from '@/shared/components/ConfirmDeleteSheet';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { useFloatingFooterOffset } from '@/shared/components/FloatingTabBar';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { useFlowStore } from '@/shared/store/useFlowStore';

export function RunsScreen() {
  const tokens = useDesignTokens();
  const { t } = useAppI18n();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();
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
          paddingBottom: bottomOffset,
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
        rightSlot={
          runs.length > 0 ? (
            <Pressable
              accessibilityLabel={t('runs.clearConfirm')}
              onPress={() => clearSheetRef.current?.present()}
              className="w-10 h-10 rounded-full bg-well border border-border-subtle items-center justify-center"
            >
              <Trash2 size={17} color={tokens.inkSecondary} />
            </Pressable>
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
