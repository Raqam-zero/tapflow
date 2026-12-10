import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useDesignTokens } from '@/constants/theme';

interface MiniKpiSparklineProps {
  value: string;
  label: string;
  bars: [number, number, number, number];
  delta?: string;
}

/**
 * 4-bar mini KPI sparkline card (design.md 6.9).
 */
export function MiniKpiSparkline({
  value,
  label,
  bars,
  delta,
}: MiniKpiSparklineProps) {
  const tokens = useDesignTokens();
  const maxVal = Math.max(1, ...bars);

  return (
    <View className="flex-1 bg-card border border-border-subtle rounded-[16px] p-3">
      <View className="flex-row items-end justify-between mb-2">
        <Text
          numberOfLines={1}
          className="text-[22px] leading-[26px] font-bold-italic text-ink"
          style={styles.tabular}
        >
          {value}
        </Text>
        <View className="flex-row items-end gap-1 h-[20px]">
          {bars.map((v, i) => {
            const active = v > 0;
            const height = active ? Math.max(8, Math.round((v / maxVal) * 18)) : 4;
            return (
              <View
                key={i}
                style={{
                  width: 4,
                  height,
                  borderRadius: 9999,
                  backgroundColor: active
                    ? tokens.accentStroke
                    : tokens.chartInactive,
                }}
              />
            );
          })}
        </View>
      </View>

      <Text
        numberOfLines={1}
        className="text-[11px] font-medium text-ink-secondary"
      >
        {label}
      </Text>
      {delta ? (
        <Text
          numberOfLines={1}
          className="text-[11px] font-bold-italic text-accent-ink mt-0.5"
        >
          {delta}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
});
