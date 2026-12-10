import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router } from 'expo-router';
import {
  CheckCircle2,
  CircleDot,
  Clock,
  Layers,
  Play,
  Sparkles,
  Square,
  Wand2,
  Zap,
} from 'lucide-react-native';
import React, { useMemo, useRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ThirtyDaySparkline } from '@/components/charts/ThirtyDaySparkline';
import { FlowCard } from '@/components/flows/FlowCard';
import { EdgeFadeShadows } from '@/components/layout/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/components/layout/FloatingHeader';
import { useFloatingFooterOffset } from '@/components/navigation/FloatingTabBar';
import { PermissionsSheet } from '@/components/sheets/PermissionsSheet';
import { BentoKpiCard } from '@/components/ui/BentoKpiCard';
import { PillButton } from '@/components/ui/PillButton';
import { CATEGORY_META, useDesignTokens } from '@/constants/theme';
import { automationEngine } from '@/services/automationEngine';
import { useFlowStore } from '@/store/useFlowStore';
import { useRecorderStore } from '@/store/useRecorderStore';
import type { AutomationFlow } from '@/types/flow';
import { formatDurationMs, formatRelativeTime } from '@/utils/formatters';

export default function HomeScreen() {
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();
  const permissionsSheetRef = useRef<BottomSheetModal>(null);

  const flows = useFlowStore((s) => s.flows);
  const runHistory = useFlowStore((s) => s.runHistory);
  const thirtyDayActivity = useFlowStore((s) => s.thirtyDayActivity);
  const playback = useRecorderStore((s) => s.playback);
  const permissions = useRecorderStore((s) => s.permissions);

  const stats = useMemo(() => {
    const totalRuns = flows.reduce((acc, f) => acc + f.runCount, 0);
    const totalActionsExecuted = runHistory.reduce(
      (acc, r) => acc + r.executedSteps,
      0
    );
    const savedMinutes = Math.max(1, Math.round((totalRuns * 18) / 60));
    const completed = runHistory.filter((r) => r.status === 'completed').length;
    const successRate =
      runHistory.length > 0
        ? Math.round((completed / runHistory.length) * 100)
        : 100;
    return { totalRuns, totalActionsExecuted, savedMinutes, successRate };
  }, [flows, runHistory]);

  const quickFlows = useMemo(() => flows.slice(0, 3), [flows]);
  const recentRuns = useMemo(() => runHistory.slice(0, 4), [runHistory]);

  const isNativeReady =
    permissions.isNativeAvailable &&
    permissions.accessibilityEnabled &&
    permissions.overlayEnabled;

  const handleTogglePlay = (flow: AutomationFlow) => {
    if (playback.flowId === flow.id && playback.status !== 'idle') {
      void automationEngine.stopPlayback();
      return;
    }
    router.push({ pathname: '/flow/[id]', params: { id: flow.id, autoplay: '1' } });
  };

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: bottomOffset,
          paddingHorizontal: 16,
        }}
      >
        {/* Hero Record Action Card */}
        <View className="bg-card border border-border-subtle rounded-[22px] p-5 mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2 px-3 py-1 rounded-full bg-accent-tint">
              <View
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor: isNativeReady
                    ? tokens.success
                    : tokens.accentStroke,
                }}
              />
              <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
                {isNativeReady
                  ? 'Android Cross-App Engine'
                  : 'Interactive Gesture Engine'}
              </Text>
            </View>
            <Pressable
              onPress={() => permissionsSheetRef.current?.present()}
              hitSlop={8}
            >
              <Text className="text-[12px] font-semibold text-ink-secondary">
                Status
              </Text>
            </Pressable>
          </View>

          <Text className="text-[24px] leading-[30px] font-bold text-ink tracking-tight">
            Record once.{'\n'}Replay every gesture.
          </Text>
          <Text className="text-[13px] leading-[19px] font-sans text-ink-secondary mt-2 mb-5">
            Capture real taps, swipes, and app switches — confirm your flow and
            let TapFlow repeat the exact sequence automatically.
          </Text>

          <View className="flex-row gap-2.5">
            <View className="flex-1">
              <PillButton
                label="Record Flow"
                variant="primary"
                leftIcon={
                  <CircleDot
                    size={17}
                    color={tokens.onAccent}
                    strokeWidth={2.4}
                  />
                }
                onPress={() => router.push('/recorder')}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Guided flow wizard"
              onPress={() => router.push('/wizard')}
              className="h-[52px] px-4 rounded-full bg-well border border-border-subtle flex-row items-center justify-center gap-1.5 active:opacity-80"
            >
              <Wand2 size={16} color={tokens.accentInk} />
              <Text className="text-[14px] font-semibold text-ink">Wizard</Text>
            </Pressable>
          </View>
        </View>

        {/* 2x2 Bento KPI Grid (design.md 6.3) */}
        <View className="gap-3 mb-4">
          <View className="flex-row gap-3">
            <BentoKpiCard
              value={String(flows.length)}
              label="Saved Flows"
              icon={<Layers size={16} color={tokens.accentInk} />}
              onPress={() => router.push('/(tabs)/flows')}
            />
            <BentoKpiCard
              value={stats.totalRuns > 99 ? '+99' : String(stats.totalRuns)}
              label="Total Replays"
              icon={<Zap size={16} color={tokens.accentInk} />}
              onPress={() => router.push('/(tabs)/analytics')}
            />
          </View>

          <View className="flex-row gap-3">
            <BentoKpiCard
              value={`${stats.savedMinutes}m`}
              label="Time Saved"
              icon={<Clock size={16} color={tokens.accentInk} />}
              onPress={() => router.push('/(tabs)/analytics')}
            />
            <BentoKpiCard
              value={`${stats.successRate}%`}
              label="Precision"
              accentDotColor={tokens.success}
              icon={<Sparkles size={16} color={tokens.accentInk} />}
              onPress={() => router.push('/(tabs)/analytics')}
            />
          </View>
        </View>

        {/* 30-Day Activity Sparkline (design.md 6.9) */}
        <View className="mb-5">
          <ThirtyDaySparkline data={thirtyDayActivity} />
        </View>

        {/* Quick Replay Section */}
        <View className="flex-row items-center justify-between mb-3 px-0.5">
          <Text className="text-[16px] font-semibold text-ink">
            Quick Replay
          </Text>
          <Pressable onPress={() => router.push('/(tabs)/flows')} hitSlop={8}>
            <Text className="text-[13px] font-semibold text-accent-ink">
              See all ({flows.length})
            </Text>
          </Pressable>
        </View>

        <View className="mb-4">
          {quickFlows.map((flow) => (
            <FlowCard
              key={flow.id}
              flow={flow}
              isPlaying={
                playback.flowId === flow.id && playback.status !== 'idle'
              }
              onPress={() =>
                router.push({ pathname: '/flow/[id]', params: { id: flow.id } })
              }
              onPlayPress={() => handleTogglePlay(flow)}
            />
          ))}
        </View>

        {/* Recent Execution Activity Feed (design.md 6.10 avatar micro-badge style) */}
        <View className="bg-card border border-border-subtle rounded-[20px] p-4">
          <View className="flex-row items-center justify-between mb-2">
            <Text className="text-[15px] font-semibold text-ink">
              Recent Executions
            </Text>
            <Pressable
              onPress={() => router.push('/(tabs)/analytics')}
              hitSlop={8}
            >
              <Text className="text-[12px] font-semibold text-ink-muted">
                History
              </Text>
            </Pressable>
          </View>

          {recentRuns.length === 0 ? (
            <Text className="text-[13px] font-sans text-ink-muted py-4 text-center">
              Your execution log is clear. Replay any flow to track activity.
            </Text>
          ) : (
            recentRuns.map((run, idx) => {
              const cat = CATEGORY_META[run.category];
              const badgeColor = tokens[cat.badgeKey];
              const isLast = idx === recentRuns.length - 1;
              return (
                <Pressable
                  key={run.id}
                  onPress={() =>
                    router.push({
                      pathname: '/flow/[id]',
                      params: { id: run.flowId },
                    })
                  }
                  className={`flex-row items-center gap-3 py-3 ${
                    !isLast ? 'border-b border-border-subtle' : ''
                  }`}
                >
                  <View className="relative">
                    <View className="w-10 h-10 rounded-full bg-well items-center justify-center">
                      <Text
                        className="text-[12px] font-bold-italic"
                        style={{ color: badgeColor }}
                      >
                        {run.targetAppName.slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <View
                      className="w-[18px] h-[18px] rounded-full items-center justify-center absolute -bottom-0.5 -right-0.5 border-2"
                      style={{
                        backgroundColor:
                          run.status === 'completed'
                            ? tokens.success
                            : tokens.danger,
                        borderColor: tokens.card,
                      }}
                    >
                      {run.status === 'completed' ? (
                        <CheckCircle2 size={10} color="#000000" strokeWidth={3} />
                      ) : (
                        <Square size={7} color="#FFFFFF" fill="#FFFFFF" />
                      )}
                    </View>
                  </View>

                  <View className="flex-1">
                    <View className="flex-row items-center gap-1.5">
                      <Text
                        numberOfLines={1}
                        className="text-[14px] font-semibold text-ink flex-shrink"
                      >
                        {run.flowName}
                      </Text>
                      <Text className="text-[12px] font-sans text-ink-muted">
                        · {formatRelativeTime(run.startedAt)}
                      </Text>
                    </View>
                    <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
                      {run.executedSteps} steps · {run.speedMultiplier}× speed ·{' '}
                      {formatDurationMs(run.durationMs)}
                    </Text>
                  </View>

                  <Play size={14} color={tokens.inkMuted} />
                </Pressable>
              );
            })
          )}
        </View>
      </ScrollView>

      <EdgeFadeShadows />
      <FloatingHeader
        variant="dashboard"
        title="TapFlow"
        subtitle="Gesture Automation"
        onPermissionsPress={() => permissionsSheetRef.current?.present()}
      />
      <PermissionsSheet sheetRef={permissionsSheetRef} />
    </View>
  );
}
