import React, { useId, useState } from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useDesignTokens } from '@/constants/theme';

interface SplineAreaChartProps {
  title: string;
  subtitle?: string;
  metricValue: string;
  deltaLabel: string;
  series: number[];
  comparisonSeries?: number[];
  labels?: string[];
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

/**
 * Smooth spline area chart with vertical accent gradient and muted baseline series (design.md 6.9).
 */
export function SplineAreaChart({
  title,
  subtitle,
  metricValue,
  deltaLabel,
  series,
  comparisonSeries,
  labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
}: SplineAreaChartProps) {
  const tokens = useDesignTokens();
  const gradientId = useId().replace(/:/g, '');
  const [chartWidth, setChartWidth] = useState(280);
  const chartHeight = 112;
  const padY = 12;

  const allValues = [...series, ...(comparisonSeries ?? [])];
  const maxVal = Math.max(1, ...allValues);

  const toCoords = (values: number[]) => {
    const stepX = values.length > 1 ? chartWidth / (values.length - 1) : chartWidth;
    return values.map((val, idx) => ({
      x: idx * stepX,
      y: padY + (1 - val / maxVal) * (chartHeight - padY * 2),
    }));
  };

  const mainPoints = toCoords(series);
  const mainLine = buildSmoothPath(mainPoints);
  const areaPath =
    mainPoints.length > 1
      ? `${mainLine} L ${mainPoints[mainPoints.length - 1].x} ${chartHeight} L ${mainPoints[0].x} ${chartHeight} Z`
      : '';

  const compPoints = comparisonSeries ? toCoords(comparisonSeries) : [];
  const compLine = compPoints.length > 1 ? buildSmoothPath(compPoints) : '';

  return (
    <View className="bg-card border border-border-subtle rounded-[20px] p-4">
      <View className="flex-row items-start justify-between mb-3">
        <View>
          <Text className="text-[15px] font-semibold text-ink">{title}</Text>
          {subtitle ? (
            <Text className="text-[12px] font-sans text-ink-muted mt-0.5">
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View className="items-end">
          <Text className="text-[22px] leading-[26px] font-bold-italic text-ink">
            {metricValue}
          </Text>
          <Text className="text-[12px] font-bold-italic text-accent-ink">
            {deltaLabel}
          </Text>
        </View>
      </View>

      <View
        className="w-full"
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0) setChartWidth(w);
        }}
      >
        <Svg width={chartWidth} height={chartHeight}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop
                offset="0%"
                stopColor={tokens.accentStroke}
                stopOpacity={tokens.isDark ? 0.24 : 0.28}
              />
              <Stop
                offset="100%"
                stopColor={tokens.accentStroke}
                stopOpacity={0}
              />
            </LinearGradient>
          </Defs>

          {compLine ? (
            <Path
              d={compLine}
              fill="none"
              stroke={tokens.chartInactive}
              strokeWidth={1.5}
              strokeDasharray="4 4"
            />
          ) : null}

          {areaPath ? <Path d={areaPath} fill={`url(#${gradientId})`} /> : null}

          {mainLine ? (
            <Path
              d={mainLine}
              fill="none"
              stroke={tokens.accentStroke}
              strokeWidth={2.2}
            />
          ) : null}
        </Svg>
      </View>

      <View className="flex-row items-center justify-between mt-2">
        {labels.map((lbl) => (
          <Text key={lbl} className="text-[11px] font-semibold text-ink-muted">
            {lbl}
          </Text>
        ))}
      </View>

      <View className="flex-row items-center gap-4 mt-3 pt-2.5 border-t border-border-subtle">
        <View className="flex-row items-center gap-1.5">
          <View
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: tokens.accentStroke }}
          />
          <Text className="text-[11px] font-medium text-ink-secondary">
            Completed runs
          </Text>
        </View>
        {comparisonSeries ? (
          <View className="flex-row items-center gap-1.5">
            <View
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: tokens.chartInactive }}
            />
            <Text className="text-[11px] font-medium text-ink-muted">
              Previous period
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
