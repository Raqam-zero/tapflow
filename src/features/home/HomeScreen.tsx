import { router } from 'expo-router';
import {
  History,
  Layers,
  Moon,
  Play,
  Settings,
  Sun,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { FlowGridCard } from '@/features/flows/components/FlowGridCard';
import { EngineStatusCard } from '@/features/home/components/EngineStatusCard';
import { QuickRecordCard } from '@/features/home/components/QuickRecordCard';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { useFloatingFooterOffset } from '@/shared/components/FloatingTabBar';
import { useDesignTokens } from '@/shared/constants/theme';
import { automationEngine } from '@/shared/services/automationEngine';
import { useFlowStore } from '@/shared/store/useFlowStore';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import { useSettingsStore } from '@/shared/store/useSettingsStore';
import type { AutomationFlow } from '@/shared/types/flow';

export function HomeScreen() {
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();
  const bottomOffset = useFloatingFooterOffset();

  const flows = useFlowStore((s) => s.flows);
  const runs = useFlowStore((s) => s.runs);
  const permissions = useRecorderStore((s) => s.permissions);
  const playback = useRecorderStore((s) => s.playback);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);

  const totalReplays = flows.reduce((sum, f) => sum + f.runCount, 0);
  const recentFlows = flows.slice(0, 4);

  const handlePlay = (flow: AutomationFlow) => {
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
          gap: 14,
        }}
      >
        <QuickRecordCard onStartRecord={() => router.push('/recorder')} />

        <EngineStatusCard
          permissions={permissions}
          onConfigure={() => router.push('/(tabs)/settings')}
        />

        {/* Minimal 2x2 summary grid matching the reference card silhouette */}
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => router.push('/(tabs)/flows')}
            className="flex-1 bg-card border border-border-subtle rounded-[24px] p-5 min-h-[136px] justify-between active:opacity-85"
          >
            <Layers size={26} color={tokens.ink} strokeWidth={2} />
            <View className="mt-6">
              <Text className="text-[16px] font-bold text-ink">Recordings</Text>
              <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
                {flows.length} saved
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push('/(tabs)/runs')}
            className="flex-1 bg-card border border-border-subtle rounded-[24px] p-5 min-h-[136px] justify-between active:opacity-85"
          >
            <History size={26} color={tokens.ink} strokeWidth={2} />
            <View className="mt-6">
              <Text className="text-[16px] font-bold text-ink">Replays</Text>
              <Text className="text-[12px] font-sans text-ink-secondary mt-0.5">
                {totalReplays} total · {runs.length} recent
              </Text>
            </View>
          </Pressable>
        </View>

        {recentFlows.length > 0 ? (
          <View className="mt-1">
            <View className="flex-row items-center justify-between mb-2 px-1">
              <Text className="text-[16px] font-bold text-ink">Quick Run</Text>
              <Pressable onPress={() => router.push('/(tabs)/flows')} hitSlop={8}>
                <Text className="text-[13px] font-semibold text-accent-ink">
                  All
                </Text>
              </Pressable>
            </View>

            <View className="flex-row flex-wrap -mx-1.5">
              {recentFlows.map((flow) => (
                <View key={flow.id} className="w-1/2">
                  <FlowGridCard
                    flow={flow}
                    isPlaying={
                      playback.flowId === flow.id && playback.status !== 'idle'
                    }
                    onPress={() =>
                      router.push({ pathname: '/flow/[id]', params: { id: flow.id } })
                    }
                    onLongPress={() =>
                      router.push({ pathname: '/flow/[id]', params: { id: flow.id } })
                    }
                    onPlayPress={() => handlePlay(flow)}
                  />
                </View>
              ))}
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => router.push('/recorder')}
            className="bg-card border border-border-subtle rounded-[24px] p-5 flex-row items-center gap-3"
          >
            <Play size={22} color={tokens.accentInk} />
            <Text className="text-[14px] font-semibold text-ink">
              Record your first sequence to see quick replays here
            </Text>
          </Pressable>
        )}
      </ScrollView>

      <EdgeFadeShadows />

      <FloatingHeader
        title="TapFlow"
        rightSlot={
          <View className="flex-row items-center gap-1.5">
            <Pressable
              accessibilityLabel="Toggle theme"
              onPress={() => setThemePreference(tokens.isDark ? 'light' : 'dark')}
              hitSlop={6}
              className="w-10 h-10 rounded-full bg-well items-center justify-center active:opacity-75"
            >
              {tokens.isDark ? (
                <Sun size={18} color={tokens.accentInk} />
              ) : (
                <Moon size={18} color={tokens.ink} />
              )}
            </Pressable>
            <Pressable
              accessibilityLabel="Settings"
              onPress={() => router.push('/(tabs)/settings')}
              hitSlop={6}
              className="w-10 h-10 rounded-full bg-well items-center justify-center active:opacity-75"
            >
              <Settings size={18} color={tokens.ink} />
            </Pressable>
          </View>
        }
      />
    </View>
  );
}
