import { ArrowUpDown, RotateCcw, Trash2 } from 'lucide-react-native';
import React, { useCallback, useMemo } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import type Animated from 'react-native-reanimated';
import type { AnimatedRef } from 'react-native-reanimated';
import Sortable, { type SortableGridRenderItem } from 'react-native-sortables';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { FlowAction } from '@/shared/types/flow';
import { formatDurationMs } from '@/shared/utils/formatters';

interface CapturedStepsCardProps {
  steps: FlowAction[];
  visibleCount: number;
  scrollRef: AnimatedRef<Animated.ScrollView>;
  onReorder: (steps: FlowAction[]) => void;
  onRemove: (stepId: string) => void;
  onClear: () => void;
}

export function CapturedStepsCard({
  steps,
  visibleCount,
  scrollRef,
  onReorder,
  onRemove,
  onClear,
}: CapturedStepsCardProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const visibleSteps = useMemo(
    () => steps.slice(0, visibleCount),
    [steps, visibleCount]
  );

  const renderStep = useCallback<SortableGridRenderItem<FlowAction>>(
    ({ item, index }) => (
      <View
        className={`${rowDir} items-center bg-well rounded-[14px] px-3 py-2.5 gap-2`}
      >
        <Sortable.Handle>
          <View className="w-8 h-8 items-center justify-center">
            <ArrowUpDown size={15} color={tokens.inkMuted} />
          </View>
        </Sortable.Handle>

        <View className="flex-1">
          <Text
            numberOfLines={1}
            className={`text-[13px] font-semibold text-ink ${textAlign}`}
          >
            {index + 1}. {item.targetLabel ?? t(`actions.${item.type}`)}
          </Text>
          <Text className={`text-[11px] font-sans text-ink-muted ${textAlign}`}>
            {t(`actions.${item.type}`)} · +{formatDurationMs(item.delayMs)}
          </Text>
        </View>

        <ScalePressable
          accessibilityLabel="Remove step"
          onPress={() => onRemove(item.id)}
          hitSlop={8}
          scaleTo={0.9}
          className="w-8 h-8 items-center justify-center"
        >
          <Trash2 size={15} color={tokens.danger} />
        </ScalePressable>
      </View>
    ),
    [onRemove, rowDir, t, textAlign, tokens.danger, tokens.inkMuted]
  );

  const hasMore = visibleSteps.length < steps.length;

  return (
    <View className="bg-card rounded-[24px] p-4">
      <View className={`${rowDir} items-center justify-between mb-3`}>
        <Text className="text-[14px] font-bold text-ink">
          {t('recorder.capturedSteps', { count: steps.length })}
        </Text>
        {steps.length > 0 ? (
          <ScalePressable
            onPress={onClear}
            scaleTo={0.94}
            className={`${rowDir} items-center gap-1`}
          >
            <RotateCcw size={13} color={tokens.inkMuted} />
            <Text className="text-[12px] font-medium text-ink-muted">
              {t('recorder.clear')}
            </Text>
          </ScalePressable>
        ) : null}
      </View>

      {steps.length === 0 ? (
        <Text className="text-[13px] font-sans text-ink-muted py-3 text-center">
          {t('recorder.noSteps')}
        </Text>
      ) : (
        <>
          <Sortable.Grid
            columns={1}
            customHandle
            dragActivationDelay={0}
            overDrag="vertical"
            rowGap={8}
            data={visibleSteps}
            keyExtractor={(item) => item.id}
            renderItem={renderStep}
            scrollableRef={scrollRef}
            hapticsEnabled
            activeItemScale={1.02}
            onDragEnd={({ data }) =>
              onReorder([...data, ...steps.slice(visibleSteps.length)])
            }
          />
          {hasMore ? (
            <View className="items-center pt-4 pb-1 gap-1">
              <ActivityIndicator size="small" color={tokens.accentInk} />
              <Text className="text-[11px] font-medium text-ink-muted">
                {visibleSteps.length} / {steps.length}
              </Text>
            </View>
          ) : null}
        </>
      )}
    </View>
  );
}
