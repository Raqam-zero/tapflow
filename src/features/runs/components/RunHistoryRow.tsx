import { CheckCircle2, Play, Square } from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { RunHistoryItem } from '@/shared/types/flow';
import { formatDurationMs, formatRelativeTime } from '@/shared/utils/formatters';

interface RunHistoryRowProps {
  run: RunHistoryItem;
  onPress: () => void;
  onRerun: () => void;
}

export function RunHistoryRow({ run, onPress, onRerun }: RunHistoryRowProps) {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const completed = run.status === 'completed';
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <ScalePressable
      onPress={onPress}
      scaleTo={0.98}
      className={`bg-card border border-border-subtle rounded-[20px] px-4 py-3.5 mb-2.5 ${rowDir} items-center gap-3`}
    >
      <View className="w-10 h-10 rounded-full bg-well items-center justify-center">
        {completed ? (
          <CheckCircle2 size={19} color={tokens.success} />
        ) : (
          <Square size={14} color={tokens.danger} fill={tokens.danger} />
        )}
      </View>

      <View className="flex-1">
        <Text numberOfLines={1} className={`text-[15px] font-bold text-ink ${textAlign}`}>
          {run.flowName}
        </Text>
        <Text
          numberOfLines={1}
          className={`text-[12px] font-sans text-ink-secondary mt-0.5 ${textAlign}`}
        >
          {t('flows.stepsCount', { count: run.executedSteps })} ·{' '}
          {formatDurationMs(run.durationMs)} ·{' '}
          {formatRelativeTime(run.startedAt, t)}
        </Text>
      </View>

      <ScalePressable
        accessibilityLabel={run.flowName}
        onPress={onRerun}
        hitSlop={8}
        scaleTo={0.9}
        className="w-9 h-9 rounded-full bg-well items-center justify-center"
      >
        <Play size={14} color={tokens.accentInk} fill={tokens.accentInk} />
      </ScalePressable>
    </ScalePressable>
  );
}
