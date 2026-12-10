import React from 'react';
import { Text, View } from 'react-native';
import { useDesignTokens } from '@/constants/theme';

interface ThirtyDaySparklineProps {
  data: number[];
  title?: string;
  highlightLabel?: string;
}

/**
 * 30-Day Activity Sparkline (design.md 6.9):
 * Baseline of 30 evenly spaced 4px dots; active days rise as 5px pill-capped bars.
 */
export function ThirtyDaySparkline({
  data,
  title = '30-Day Automation Activity',
  highlightLabel,
}: ThirtyDaySparklineProps) {
  const tokens = useDesignTokens();
  const points = data.slice(-30);
  const maxVal = Math.max(1, ...points);
  const totalRuns = points.reduce((sum, n) => sum + n, 0);

  return (
    <View className="bg-card border border-border-subtle rounded-[20px] p-4">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-[15px] font-semibold text-ink">{title}</Text>
          <Text className="text-[12px] font-sans text-ink-muted mt-0.5">
            Last 30 days
          </Text>
        </View>
        <View className="px-2.5 py-1 rounded-full bg-accent-tint">
          <Text className="text-[12px] font-bold-italic text-accent-ink">
            {highlightLabel ?? `${totalRuns} runs`}
          </Text>
        </View>
      </View>

      <View className="h-[52px] flex-row items-end justify-between px-0.5">
        {points.map((value, idx) => {
          const active = value > 0;
          const barHeight = active
            ? Math.max(10, Math.round((value / maxVal) * 48))
            : 4;
          return (
            <View
              key={idx}
              style={{
                width: active ? 5 : 4,
                height: barHeight,
                borderRadius: 9999,
                backgroundColor: active
                  ? tokens.accentStroke
                  : tokens.chartInactive,
              }}
            />
          );
        })}
      </View>

      <View className="flex-row items-center justify-between mt-2.5">
        <Text className="text-[11px] font-semibold text-ink-muted">30d ago</Text>
        <Text className="text-[11px] font-semibold text-ink-muted">15d ago</Text>
        <Text className="text-[11px] font-semibold text-accent-ink">Today</Text>
      </View>
    </View>
  );
}
