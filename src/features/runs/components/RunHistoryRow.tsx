import { CheckCircle2, Play, Square } from 'lucide-react-native';
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useDesignTokens } from '@/shared/constants/theme';
import type { RunHistoryItem } from '@/shared/types/flow';
import { formatDurationMs, formatRelativeTime } from '@/shared/utils/formatters';

interface RunHistoryRowProps {
  run: RunHistoryItem;
  onPress: () => void;
  onRerun: () => void;
}

export function RunHistoryRow({ run, onPress, onRerun }: RunHistoryRowProps) {
  const tokens = useDesignTokens();
  const completed = run.status === 'completed';

  return (
    <Pressable
      onPress={onPress}
      className="bg-card border border-border-subtle rounded-[20px] px-4 py-3.5 mb-2.5 flex-row items-center gap-3 active:opacity-85"
    >
      <View className="w-10 h-10 rounded-full bg-well items-center justify-center">
        {completed ? (
          <CheckCircle2 size={19} color={tokens.success} />
        ) : (
          <Square size={14} color={tokens.danger} fill={tokens.danger} />
        )}
      </View>

      <View className="flex-1">
        <Text numberOfLines={1} className="text-[15px] font-bold text-ink">
          {run.flowName}
        </Text>
        <Text numberOfLines={1} className="text-[12px] font-sans text-ink-secondary mt-0.5">
          {run.executedSteps} steps · {formatDurationMs(run.durationMs)} ·{' '}
          {formatRelativeTime(run.startedAt)}
        </Text>
      </View>

      <Pressable
        accessibilityLabel={`Replay ${run.flowName}`}
        onPress={onRerun}
        hitSlop={8}
        className="w-9 h-9 rounded-full bg-well items-center justify-center active:opacity-75"
      >
        <Play size={14} color={tokens.accentInk} fill={tokens.accentInk} />
      </Pressable>
    </Pressable>
  );
}
