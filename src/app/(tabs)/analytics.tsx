import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router } from 'expo-router';
import { CheckCircle2, Square } from 'lucide-react-native';
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MiniKpiSparkline } from '@/components/charts/MiniKpiSparkline';
import { SplineAreaChart } from '@/components/charts/SplineAreaChart';
import { EdgeFadeShadows } from '@/components/layout/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/components/layout/FloatingHeader';
import { useFloatingFooterOffset } from '@/components/navigation/FloatingTabBar';
import { PermissionsSheet } from '@/components/sheets/PermissionsSheet';
import { Chip } from '@/components/ui/Chip';
import { CATEGORY_META, useDesignTokens } from '@/constants/theme';
import { useFlowStore } from '@/store/useFlowStore';
import type { RunHistoryItem } from '@/types/flow';
import { formatDurationMs, formatRelativeTime } from '@/utils/formatters';

type Timeframe = '7D' | '30D' | '90D';

export default function AnalyticsScreen() {
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();
  const permissionsSheetRef = useRef<BottomSheetModal>(null);

  const [timeframe, setTimeframe] = useState<Timeframe>('30D');
  const flows = useFlowStore((s) => s.flows);
  const runHistory = useFlowStore((s) => s.runHistory);
  const thirtyDayActivity = useFlowStore((s) => s.thirtyDayActivity);

  const metrics = useMemo(() => {
    const scale = timeframe === '7D' ? 0.35 : timeframe === '30D' ? 1 : 2.6;
    const totalRuns = Math.max(
      runHistory.length,
      Math.round(flows.reduce((s, f) => s + f.runCount, 0) * scale)
    );
    const totalSteps = Math.max(
      runHistory.reduce((s, r) => s + r.executedSteps, 0),
      Math.round(totalRuns * 4.2)
    );
    const savedMins = Math.max(2, Math.round((totalRuns * 20) / 60));
    const completed = runHistory.filter((r) => r.status === 'completed').length;
    const reliability =
      runHistory.length > 0
        ? Math.round((completed / runHistory.length) * 100)
        : 100;

    // Group 30-day activity into 4 weekly buckets for spline chart
    const buckets: [number, number, number, number] = [0, 0, 0, 0];
    thirtyDayActivity.slice(-28).forEach((val, idx) => {
      const b = Math.min(3, Math.floor(idx / 7));
      buckets[b] += val;
    });

    const runSeries =
      timeframe === '7D'
        ? thirtyDayActivity.slice(-7)
        : timeframe === '30D'
          ? [
              buckets[0],
              Math.round((buckets[0] + buckets[1]) / 2),
              buckets[1],
              buckets[2],
              Math.round((buckets[2] + buckets[3]) / 2),
              buckets[3],
            ]
          : [18, 24, 31, 29, 44, 52];

    const compSeries = runSeries.map((v) => Math.max(1, Math.round(v * 0.62)));
    const actionSeries = runSeries.map((v) => v * 4);

    return {
      totalRuns,
      totalSteps,
      savedMins,
      reliability,
      buckets,
      runSeries,
      compSeries,
      actionSeries,
    };
  }, [flows, runHistory, thirtyDayActivity, timeframe]);

  const topFlows = useMemo(
    () => [...flows].sort((a, b) => b.runCount - a.runCount).slice(0, 3),
    [flows]
  );

  const renderRunItem = ({ item }: { item: RunHistoryItem }) => {
    const cat = CATEGORY_META[item.category];
    const badgeColor = tokens[cat.badgeKey];
    const ok = item.status === 'completed';

    return (
      <Pressable
        onPress={() =>
          router.push({ pathname: '/flow/[id]', params: { id: item.flowId } })
        }
        className="bg-card border border-border-subtle rounded-[16px] p-3.5 mb-2.5 flex-row items-center gap-3 active:opacity-85"
      >
        <View className="relative">
          <View className="w-10 h-10 rounded-full bg-well items-center justify-center">
            <Text
              className="text-[12px] font-bold-italic"
              style={{ color: badgeColor }}
            >
              {item.targetAppName.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View
            className="w-[18px] h-[18px] rounded-full items-center justify-center absolute -bottom-0.5 -right-0.5 border-2"
            style={{
              backgroundColor: ok ? tokens.success : tokens.danger,
              borderColor: tokens.card,
            }}
          >
            {ok ? (
              <CheckCircle2 size={10} color="#000000" strokeWidth={3} />
            ) : (
              <Square size={7} color="#FFFFFF" fill="#FFFFFF" />
            )}
          </View>
        </View>

        <View className="flex-1">
          <View className="flex-row items-center justify-between">
            <Text
              numberOfLines={1}
              className="text-[14px] font-semibold text-ink flex-1 mr-2"
            >
              {item.flowName}
            </Text>
            <Text className="text-[11px] font-sans text-ink-muted">
              {formatRelativeTime(item.startedAt)}
            </Text>
          </View>
          <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
            {item.executedSteps} steps · {item.completedLoops} loop
            {item.completedLoops === 1 ? '' : 's'} · {item.speedMultiplier}× ·{' '}
            {formatDurationMs(item.durationMs)}
          </Text>
        </View>
      </Pressable>
    );
  };

  const headerContent = (
    <View className="gap-4 mb-4">
      {/* Timeframe selector pills */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row gap-2">
          {(['7D', '30D', '90D'] as Timeframe[]).map((tf) => (
            <Chip
              key={tf}
              label={tf}
              selected={timeframe === tf}
              onPress={() => setTimeframe(tf)}
            />
          ))}
        </View>
        <Text className="text-[12px] font-medium text-ink-muted">
          vs last period
        </Text>
      </View>

      {/* 4-Column Mini KPI Sparkline Strip (design.md 6.9) */}
      <View className="flex-row gap-2">
        <MiniKpiSparkline
          value={String(metrics.totalRuns)}
          label="Runs"
          bars={metrics.buckets}
          delta="+28%"
        />
        <MiniKpiSparkline
          value={String(metrics.totalSteps)}
          label="Actions"
          bars={[
            metrics.buckets[0] * 3,
            metrics.buckets[1] * 3,
            metrics.buckets[2] * 3,
            metrics.buckets[3] * 3,
          ]}
          delta="+41%"
        />
      </View>

      <View className="flex-row gap-2">
        <MiniKpiSparkline
          value={`${metrics.savedMins}m`}
          label="Time Saved"
          bars={[4, 7, 9, 12]}
          delta="+19%"
        />
        <MiniKpiSparkline
          value={`${metrics.reliability}%`}
          label="Reliability"
          bars={[90, 95, 97, metrics.reliability]}
          delta="Stable"
        />
      </View>

      {/* Smooth Spline Area Charts (design.md 6.9) */}
      <SplineAreaChart
        title="Replay Velocity"
        subtitle="Automated runs over time"
        metricValue={`${metrics.totalRuns}`}
        deltaLabel="+34% ↑"
        series={metrics.runSeries}
        comparisonSeries={metrics.compSeries}
        labels={
          timeframe === '7D'
            ? ['Mon', 'Wed', 'Fri', 'Sun']
            : ['Week 1', 'Week 2', 'Week 3', 'Week 4']
        }
      />

      <SplineAreaChart
        title="Gestures Dispatched"
        subtitle="Taps, swipes & app launches executed"
        metricValue={`${metrics.totalSteps}`}
        deltaLabel="+41% ↑"
        series={metrics.actionSeries}
        labels={
          timeframe === '7D'
            ? ['Mon', 'Wed', 'Fri', 'Sun']
            : ['Week 1', 'Week 2', 'Week 3', 'Week 4']
        }
      />

      {/* Top Active Flows Leaderboard */}
      <View className="bg-card border border-border-subtle rounded-[20px] p-4">
        <Text className="text-[15px] font-semibold text-ink mb-3">
          Most Replayed Flows
        </Text>
        {topFlows.map((flow, idx) => (
          <Pressable
            key={flow.id}
            onPress={() =>
              router.push({ pathname: '/flow/[id]', params: { id: flow.id } })
            }
            className={`flex-row items-center justify-between py-2.5 ${
              idx < topFlows.length - 1 ? 'border-b border-border-subtle' : ''
            }`}
          >
            <View className="flex-row items-center gap-3 flex-1 mr-3">
              <Text className="text-[14px] font-bold-italic text-accent-ink w-5">
                {idx + 1}.
              </Text>
              <View className="flex-1">
                <Text
                  numberOfLines={1}
                  className="text-[14px] font-semibold text-ink"
                >
                  {flow.name}
                </Text>
                <Text className="text-[12px] font-sans text-ink-muted">
                  {flow.targetAppName} · {flow.actions.length} actions
                </Text>
              </View>
            </View>
            <View className="px-2.5 py-1 rounded-full bg-well">
              <Text className="text-[12px] font-bold-italic text-ink">
                {flow.runCount} runs
              </Text>
            </View>
          </Pressable>
        ))}
      </View>

      <Text className="text-[15px] font-semibold text-ink px-0.5 mt-1">
        Execution Log ({runHistory.length})
      </Text>
    </View>
  );

  return (
    <View className="flex-1 bg-canvas">
      <FlashList
        data={runHistory}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: bottomOffset,
          paddingHorizontal: 16,
        }}
        ListHeaderComponent={headerContent}
        renderItem={renderRunItem}
        ListEmptyComponent={
          <View className="bg-card border border-border-subtle rounded-[16px] p-5 items-center">
            <Text className="text-[13px] font-sans text-ink-muted">
              No execution records yet.
            </Text>
          </View>
        }
      />

      <EdgeFadeShadows />
      <FloatingHeader
        variant="dashboard"
        title="Insights"
        subtitle="Automation Metrics"
        onPermissionsPress={() => permissionsSheetRef.current?.present()}
      />
      <PermissionsSheet sheetRef={permissionsSheetRef} />
    </View>
  );
}
