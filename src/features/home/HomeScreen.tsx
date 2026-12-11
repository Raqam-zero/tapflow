import { router } from 'expo-router';
import {
  History,
  Layers,
  Moon,
  Play,
  Settings,
  Sun,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { FlowGridCard } from '@/features/flows/components/FlowGridCard';
import { EngineStatusCard } from '@/features/home/components/EngineStatusCard';
import { QuickRecordCard } from '@/features/home/components/QuickRecordCard';
import { AppPickerModal } from '@/shared/components/AppPickerModal';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import { FloatingHeader } from '@/shared/components/FloatingHeader';
import { useFloatingFooterOffset } from '@/shared/components/FloatingTabBar';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import { automationEngine } from '@/shared/services/automationEngine';
import { useFlowStore } from '@/shared/store/useFlowStore';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import { useSettingsStore } from '@/shared/store/useSettingsStore';
import type { AutomationFlow } from '@/shared/types/flow';

export function HomeScreen() {
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const bottomOffset = useFloatingFooterOffset();
  const [appPickerOpen, setAppPickerOpen] = useState(false);

  const flows = useFlowStore((s) => s.flows);
  const runs = useFlowStore((s) => s.runs);
  const permissions = useRecorderStore((s) => s.permissions);
  const playback = useRecorderStore((s) => s.playback);
  const openRecorder = useRecorderStore((s) => s.openRecorder);
  const setThemePreference = useSettingsStore((s) => s.setThemePreference);
  const recordingMode = useSettingsStore((s) => s.recordingMode);
  const updateRecordingFilters = useSettingsStore(
    (s) => s.updateRecordingFilters
  );

  const nativeReady =
    permissions.isNativeAvailable &&
    permissions.accessibilityEnabled &&
    permissions.overlayEnabled;

  const totalReplays = flows.reduce((sum, f) => sum + f.runCount, 0);
  const recentFlows = flows.slice(0, 4);
  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const alignItems = isRTL ? 'items-end' : 'items-start';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  const handlePlay = (flow: AutomationFlow) => {
    if (playback.flowId === flow.id && playback.status !== 'idle') {
      void automationEngine.stopPlayback();
      return;
    }
    router.push({ pathname: '/flow/[id]', params: { id: flow.id, autoplay: '1' } });
  };

  const handleRecordInApp = () => {
    if (!nativeReady) {
      router.push('/(tabs)/settings');
      return;
    }
    setAppPickerOpen(true);
  };

  const handleRecordAnywhere = () => {
    if (nativeReady) {
      void automationEngine.startRecording('native_android', {
        forceMinimize: true,
      });
    } else {
      openRecorder();
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      {/* Regular non-floating header on the Home screen */}
      <FloatingHeader
        floating={false}
        title={t('home.title')}
        rightSlot={
          <View className="flex-row items-center gap-2">
            <ScalePressable
              accessibilityLabel="Toggle theme"
              onPress={() => setThemePreference(tokens.isDark ? 'light' : 'dark')}
              hitSlop={6}
              scaleTo={0.92}
              className="w-10 h-10 rounded-full bg-well items-center justify-center"
            >
              {tokens.isDark ? (
                <Sun size={18} color={tokens.accentInk} />
              ) : (
                <Moon size={18} color={tokens.ink} />
              )}
            </ScalePressable>
            <ScalePressable
              accessibilityLabel={t('tabs.settings')}
              onPress={() => router.push('/(tabs)/settings')}
              hitSlop={6}
              scaleTo={0.92}
              className="w-10 h-10 rounded-full bg-well items-center justify-center"
            >
              <Settings size={18} color={tokens.ink} />
            </ScalePressable>
          </View>
        }
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: 8,
          paddingBottom: bottomOffset,
          paddingHorizontal: 16,
          gap: 14,
        }}
      >
        <EngineStatusCard
          permissions={permissions}
          onConfigure={() => router.push('/(tabs)/settings')}
        />

        <QuickRecordCard
          recordingMode={recordingMode}
          onChangeMode={(mode) =>
            updateRecordingFilters({ recordingMode: mode })
          }
          onRecordInApp={handleRecordInApp}
          onRecordAnywhere={handleRecordAnywhere}
        />

        <View className={`${rowDir} gap-3`}>
          <ScalePressable
            onPress={() => router.push('/(tabs)/flows')}
            scaleTo={0.97}
            containerClassName="flex-1"
            className={`flex-1 bg-card border border-border-subtle rounded-[24px] p-5 min-h-[136px] justify-between ${alignItems}`}
          >
            <Layers size={26} color={tokens.ink} strokeWidth={2} />
            <View className="mt-6 w-full">
              <Text className={`text-[16px] font-bold text-ink ${textAlign}`}>
                {t('home.recordingsCard')}
              </Text>
              <Text className={`text-[12px] font-sans text-ink-secondary mt-0.5 ${textAlign}`}>
                {t('home.savedCount', { count: flows.length })}
              </Text>
            </View>
          </ScalePressable>

          <ScalePressable
            onPress={() => router.push('/runs')}
            scaleTo={0.97}
            containerClassName="flex-1"
            className={`flex-1 bg-card border border-border-subtle rounded-[24px] p-5 min-h-[136px] justify-between ${alignItems}`}
          >
            <History size={26} color={tokens.ink} strokeWidth={2} />
            <View className="mt-6 w-full">
              <Text className={`text-[16px] font-bold text-ink ${textAlign}`}>
                {t('home.replaysCard')}
              </Text>
              <Text className={`text-[12px] font-sans text-ink-secondary mt-0.5 ${textAlign}`}>
                {t('home.replaysSummary', {
                  total: totalReplays,
                  recent: runs.length,
                })}
              </Text>
            </View>
          </ScalePressable>
        </View>

        {recentFlows.length > 0 ? (
          <View className="mt-1">
            <View className={`${rowDir} items-center justify-between mb-2 px-1`}>
              <Text className="text-[16px] font-bold text-ink">
                {t('home.quickRun')}
              </Text>
              <ScalePressable onPress={() => router.push('/(tabs)/flows')} hitSlop={8} scaleTo={0.94}>
                <Text className="text-[13px] font-semibold text-accent-ink">
                  {t('home.seeAll')}
                </Text>
              </ScalePressable>
            </View>

            <View className={`${rowDir} flex-wrap -mx-1.5`}>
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
                    onPlayPress={() => handlePlay(flow)}
                  />
                </View>
              ))}
            </View>
          </View>
        ) : (
          <View className="bg-card border border-border-subtle rounded-[24px] p-6 items-center gap-2">
            <Play size={22} color={tokens.inkMuted} />
            <Text className="text-[13px] font-sans text-ink-secondary text-center">
              {t('home.emptyQuickRun')}
            </Text>
          </View>
        )}
      </ScrollView>

      <EdgeFadeShadows showTop={false} />

      <AppPickerModal
        visible={appPickerOpen}
        onClose={() => setAppPickerOpen(false)}
        onSelect={(app) => {
          setAppPickerOpen(false);
          void automationEngine.startRecording('native_android', {
            forceMinimize: true,
            targetPackageName: app.packageName,
            targetAppName: app.appName,
          });
        }}
      />
    </View>
  );
}
