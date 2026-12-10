import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Clock,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  SlidersHorizontal,
  Square,
  Star,
  Trash2,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionStepRow } from '@/components/flows/ActionStepRow';
import { EdgeFadeShadows } from '@/components/layout/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/components/layout/FloatingHeader';
import { InteractiveStage } from '@/components/recorder/InteractiveStage';
import { ConfirmDeleteSheet } from '@/components/sheets/ConfirmDeleteSheet';
import { EditStepSheet } from '@/components/sheets/EditStepSheet';
import { PlaybackConfigSheet } from '@/components/sheets/PlaybackConfigSheet';
import { SaveRecordingSheet } from '@/components/sheets/SaveRecordingSheet';
import { PillButton } from '@/components/ui/PillButton';
import { SANDBOX_APPS } from '@/constants/seedData';
import { CATEGORY_META, useDesignTokens } from '@/constants/theme';
import { automationEngine } from '@/services/automationEngine';
import { useFlowStore } from '@/store/useFlowStore';
import { useRecorderStore } from '@/store/useRecorderStore';
import type { FlowAction } from '@/types/flow';
import { computeFlowDurationMs, formatDurationMs } from '@/utils/formatters';

export default function FlowDetailScreen() {
  const { id, autoplay } = useLocalSearchParams<{
    id: string;
    autoplay?: string;
  }>();

  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();

  const flow = useFlowStore((s) => s.flows.find((f) => f.id === id));
  const updateFlow = useFlowStore((s) => s.updateFlow);
  const deleteFlow = useFlowStore((s) => s.deleteFlow);
  const toggleFavorite = useFlowStore((s) => s.toggleFavorite);
  const updateFlowStep = useFlowStore((s) => s.updateFlowStep);
  const deleteFlowStep = useFlowStore((s) => s.deleteFlowStep);
  const addFlowStep = useFlowStore((s) => s.addFlowStep);
  const moveFlowStep = useFlowStore((s) => s.moveFlowStep);

  const playback = useRecorderStore((s) => s.playback);
  const activeSandboxApp = useRecorderStore((s) => s.activeSandboxApp);
  const setActiveSandboxApp = useRecorderStore((s) => s.setActiveSandboxApp);

  const [editingStep, setEditingStep] = useState<FlowAction | null>(null);
  const autoplayTriggeredRef = useRef(false);

  const editFlowSheetRef = useRef<BottomSheetModal>(null);
  const playbackSheetRef = useRef<BottomSheetModal>(null);
  const editStepSheetRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);

  const isThisFlowActive =
    flow != null && playback.flowId === flow.id && playback.status !== 'idle';

  const stageApp = useMemo(() => {
    if (isThisFlowActive) return activeSandboxApp;
    if (!flow) return SANDBOX_APPS[0];
    return (
      SANDBOX_APPS.find(
        (a) =>
          a.packageName === flow.targetPackageName ||
          a.appName.toLowerCase() === flow.targetAppName.toLowerCase()
      ) ?? {
        id: 'custom',
        appName: flow.targetAppName,
        packageName: flow.targetPackageName,
        category: flow.category,
        accentColor: tokens.accent,
        shortCode: flow.targetAppName.slice(0, 2).toUpperCase(),
        tagline: flow.notes || 'Custom recorded flow',
      }
    );
  }, [flow, isThisFlowActive, activeSandboxApp, tokens.accent]);

  useEffect(() => {
    if (
      autoplay === '1' &&
      flow &&
      !autoplayTriggeredRef.current &&
      playback.status === 'idle'
    ) {
      autoplayTriggeredRef.current = true;
      setActiveSandboxApp(stageApp);
      void automationEngine.playFlow(flow, { countdownSeconds: 1 });
    }
  }, [autoplay, flow, playback.status, setActiveSandboxApp, stageApp]);

  if (!flow) {
    return (
      <View className="flex-1 bg-canvas items-center justify-center px-6">
        <Text className="text-[18px] font-semibold text-ink mb-2">
          Flow not found
        </Text>
        <Text className="text-[13px] font-sans text-ink-secondary mb-5 text-center">
          This macro may have been deleted.
        </Text>
        <PillButton
          label="Back to Flows"
          variant="primary"
          fullWidth={false}
          compact
          onPress={() => router.replace('/(tabs)/flows')}
        />
      </View>
    );
  }

  const cat = CATEGORY_META[flow.category];
  const durationStr = formatDurationMs(computeFlowDurationMs(flow));
  const bottomDockReserve = Math.max(insets.bottom, 16) + 104;

  const handleTogglePlay = () => {
    if (isThisFlowActive) {
      void automationEngine.stopPlayback();
    } else {
      setActiveSandboxApp(stageApp);
      void automationEngine.playFlow(flow);
    }
  };

  const handleAddDelayStep = () => {
    const now = Date.now();
    addFlowStep(flow.id, {
      id: `act-${now}-wait`,
      type: 'wait',
      timestamp: now,
      delayMs: 200,
      durationMs: 1000,
      x: 0.5,
      y: 0.5,
      screenWidth: 1080,
      screenHeight: 2400,
      packageName: flow.targetPackageName,
      appName: flow.targetAppName,
      targetLabel: 'Pause 1.0s',
    });
  };

  const listHeader = (
    <View className="gap-4 mb-4">
      {/* Live Visual Replay Stage */}
      <InteractiveStage
        activeApp={stageApp}
        actions={flow.actions}
        isRecording={false}
        isPlaying={isThisFlowActive && playback.status === 'playing'}
        activePlaybackAction={isThisFlowActive ? playback.activeAction : null}
        height={265}
      />

      {/* Live Replay Progress Banner */}
      {isThisFlowActive ? (
        <View className="rounded-[16px] bg-accent-tint border border-accent-stroke px-4 py-3 flex-row items-center justify-between">
          <View>
            <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
              {playback.status === 'countdown'
                ? 'Starting Soon'
                : playback.status === 'paused'
                  ? 'Replay Paused'
                  : 'Replaying Gestures'}
            </Text>
            <Text className="text-[15px] font-bold-italic text-ink mt-0.5">
              {playback.status === 'countdown'
                ? `Launching in ${playback.countdownRemaining}s…`
                : `Step ${playback.currentStepIndex + 1} / ${playback.totalSteps} · Loop ${playback.currentLoop}${
                    playback.totalLoops > 0 ? `/${playback.totalLoops}` : ' (∞)'
                  }`}
            </Text>
          </View>
          {playback.status === 'playing' || playback.status === 'paused' ? (
            <Pressable
              onPress={() =>
                playback.status === 'paused'
                  ? void automationEngine.resumePlayback()
                  : void automationEngine.pausePlayback()
              }
              className="w-10 h-10 rounded-full bg-card items-center justify-center"
            >
              {playback.status === 'paused' ? (
                <Play size={16} color={tokens.accentInk} fill={tokens.accentInk} />
              ) : (
                <Pause size={16} color={tokens.ink} />
              )}
            </Pressable>
          ) : null}
        </View>
      ) : null}

      {/* Metadata Summary Strip */}
      <View className="bg-card border border-border-subtle rounded-[20px] p-4 gap-3">
        <View className="flex-row items-start justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
              {cat.label} · {flow.targetAppName}
            </Text>
            <Text className="text-[20px] font-bold text-ink mt-0.5">
              {flow.name}
            </Text>
            {flow.notes ? (
              <Text className="text-[13px] font-sans text-ink-secondary mt-1">
                {flow.notes}
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityLabel="Edit flow details"
            onPress={() => editFlowSheetRef.current?.present()}
            className="w-9 h-9 rounded-full bg-well items-center justify-center active:opacity-80"
          >
            <Pencil size={15} color={tokens.ink} />
          </Pressable>
        </View>

        <View className="flex-row gap-2 pt-2 border-t border-border-subtle">
          <View className="flex-1 rounded-[12px] bg-well p-2.5">
            <View className="flex-row items-center gap-1">
              <Clock size={12} color={tokens.accentInk} />
              <Text className="text-[11px] font-medium text-ink-muted">
                Duration
              </Text>
            </View>
            <Text className="text-[16px] font-bold-italic text-ink mt-1">
              {durationStr}
            </Text>
          </View>

          <View className="flex-1 rounded-[12px] bg-well p-2.5">
            <View className="flex-row items-center gap-1">
              <Repeat size={12} color={tokens.warning} />
              <Text className="text-[11px] font-medium text-ink-muted">
                Loops
              </Text>
            </View>
            <Text className="text-[16px] font-bold-italic text-ink mt-1">
              {flow.playback.repeatCount === 0
                ? '∞'
                : `${flow.playback.repeatCount}×`}
            </Text>
          </View>

          <View className="flex-1 rounded-[12px] bg-well p-2.5">
            <View className="flex-row items-center gap-1">
              <Play size={12} color={tokens.info} />
              <Text className="text-[11px] font-medium text-ink-muted">
                Speed
              </Text>
            </View>
            <Text className="text-[16px] font-bold-italic text-ink mt-1">
              {flow.playback.speedMultiplier}×
            </Text>
          </View>
        </View>
      </View>

      {/* Action Timeline Header */}
      <View className="flex-row items-center justify-between px-0.5">
        <Text className="text-[15px] font-semibold text-ink">
          Action Timeline ({flow.actions.length})
        </Text>
        <Pressable
          onPress={handleAddDelayStep}
          className="px-3 py-1.5 rounded-full bg-well flex-row items-center gap-1 active:opacity-80"
        >
          <Plus size={13} color={tokens.accentInk} />
          <Text className="text-[12px] font-semibold text-ink">Add Delay</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View className="flex-1 bg-canvas">
      <FlashList
        data={flow.actions}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: bottomDockReserve,
          paddingHorizontal: 16,
        }}
        ListHeaderComponent={listHeader}
        renderItem={({ item, index }) => (
          <ActionStepRow
            action={item}
            index={index}
            total={flow.actions.length}
            isActive={
              isThisFlowActive && playback.activeAction?.id === item.id
            }
            onEdit={() => {
              setEditingStep(item);
              editStepSheetRef.current?.present();
            }}
            onDelete={() => deleteFlowStep(flow.id, item.id)}
            onMoveUp={() => moveFlowStep(flow.id, item.id, 'up')}
            onMoveDown={() => moveFlowStep(flow.id, item.id, 'down')}
          />
        )}
      />

      <EdgeFadeShadows bottomHeight={124} />

      <FloatingHeader
        variant="subscreen"
        leftIcon="back"
        title={flow.name}
        subtitle={`${flow.actions.length} actions · ${flow.runCount} runs`}
        onLeftPress={() => router.back()}
        rightSlot={
          <View className="flex-row items-center gap-1.5">
            <Pressable
              accessibilityLabel="Toggle favorite"
              onPress={() => toggleFavorite(flow.id)}
              className="w-10 h-10 rounded-full bg-well items-center justify-center active:opacity-75"
            >
              <Star
                size={17}
                color={flow.isFavorite ? tokens.warning : tokens.inkMuted}
                fill={flow.isFavorite ? tokens.warning : 'none'}
              />
            </Pressable>
            <Pressable
              accessibilityLabel="Delete flow"
              onPress={() => deleteSheetRef.current?.present()}
              className="w-10 h-10 rounded-full bg-danger-tint items-center justify-center active:opacity-75"
            >
              <Trash2 size={16} color={tokens.danger} />
            </Pressable>
          </View>
        }
      />

      {/* Floating Bottom Playback Capsule */}
      <View
        pointerEvents="box-none"
        style={[
          styles.floatingDock,
          { bottom: Math.max(insets.bottom, 14) + 6 },
        ]}
      >
        <View
          className="rounded-full bg-floating border border-floating-border p-2 flex-row items-center gap-2"
          style={tokens.isDark ? styles.darkShadow : styles.lightShadow}
        >
          <Pressable
            accessibilityLabel="Configure playback options"
            onPress={() => playbackSheetRef.current?.present()}
            className="w-12 h-12 rounded-full bg-well items-center justify-center active:opacity-80"
          >
            <SlidersHorizontal size={18} color={tokens.ink} />
          </Pressable>

          <View className="flex-1">
            <PillButton
              label={isThisFlowActive ? 'Stop Replay' : 'Replay Flow'}
              variant={isThisFlowActive ? 'danger' : 'primary'}
              disabled={flow.actions.length === 0}
              leftIcon={
                isThisFlowActive ? (
                  <Square
                    size={14}
                    color={tokens.onDanger}
                    fill={tokens.onDanger}
                  />
                ) : (
                  <Play
                    size={16}
                    color={tokens.onAccent}
                    fill={tokens.onAccent}
                  />
                )
              }
              onPress={handleTogglePlay}
            />
          </View>
        </View>
      </View>

      <SaveRecordingSheet
        sheetRef={editFlowSheetRef}
        stepCount={flow.actions.length}
        mode="edit"
        initialValues={{
          name: flow.name,
          category: flow.category,
          targetAppName: flow.targetAppName,
          targetPackageName: flow.targetPackageName,
          speedMultiplier: flow.playback.speedMultiplier,
          repeatCount: flow.playback.repeatCount,
          loopDelayMs: flow.playback.loopDelayMs,
          notes: flow.notes ?? '',
        }}
        onSubmitValues={(values) => {
          updateFlow(flow.id, {
            name: values.name,
            category: values.category,
            targetAppName: values.targetAppName,
            targetPackageName: values.targetPackageName,
            notes: values.notes,
            playback: {
              ...flow.playback,
              speedMultiplier: values.speedMultiplier,
              repeatCount: values.repeatCount,
              loopDelayMs: values.loopDelayMs,
            },
          });
        }}
      />

      <PlaybackConfigSheet
        sheetRef={playbackSheetRef}
        flowName={flow.name}
        initialConfig={flow.playback}
        onStartPlayback={(config, mode) => {
          updateFlow(flow.id, { playback: config });
          setActiveSandboxApp(stageApp);
          void automationEngine.playFlow(flow, config, mode);
        }}
      />

      <EditStepSheet
        sheetRef={editStepSheetRef}
        step={editingStep}
        onSave={(stepId, patch) => updateFlowStep(flow.id, stepId, patch)}
      />

      <ConfirmDeleteSheet
        sheetRef={deleteSheetRef}
        title="Delete flow?"
        description={`"${flow.name}" will be permanently removed along with its ${flow.actions.length} recorded gestures.`}
        confirmLabel="Delete Flow"
        onConfirm={() => {
          if (isThisFlowActive) {
            void automationEngine.stopPlayback();
          }
          deleteFlow(flow.id);
          router.replace('/(tabs)/flows');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  floatingDock: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 30,
  },
  lightShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 10,
  },
  darkShadow: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55,
    shadowRadius: 22,
    elevation: 12,
  },
});
