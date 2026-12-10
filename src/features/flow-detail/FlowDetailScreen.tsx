import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Pause,
  Pencil,
  Play,
  Plus,
  SlidersHorizontal,
  Square,
  Trash2,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Sortable, { type SortableGridRenderItem } from 'react-native-sortables';
import { EditStepSheet } from '@/features/flow-detail/components/EditStepSheet';
import { PlaybackSheet } from '@/features/flow-detail/components/PlaybackSheet';
import { ReplayCanvas } from '@/features/flow-detail/components/ReplayCanvas';
import { StepRow } from '@/features/flow-detail/components/StepRow';
import { SaveFlowSheet } from '@/features/recorder/components/SaveFlowSheet';
import { ConfirmDeleteSheet } from '@/shared/components/ConfirmDeleteSheet';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { PillButton } from '@/shared/components/PillButton';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import type { SaveFlowValues } from '@/shared/schemas/flowSchemas';
import { automationEngine } from '@/shared/services/automationEngine';
import { useFlowStore } from '@/shared/store/useFlowStore';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import type { FlowAction } from '@/shared/types/flow';
import {
  computeFlowDurationMs,
  createActionId,
  formatDurationMs,
  getNowMs,
} from '@/shared/utils/formatters';

export function FlowDetailScreen() {
  const { id, autoplay } = useLocalSearchParams<{
    id: string;
    autoplay?: string;
  }>();

  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const topOffset = useFloatingHeaderOffset();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const flow = useFlowStore((s) => s.flows.find((f) => f.id === id));
  const updateFlow = useFlowStore((s) => s.updateFlow);
  const deleteFlow = useFlowStore((s) => s.deleteFlow);
  const updateStep = useFlowStore((s) => s.updateStep);
  const deleteStep = useFlowStore((s) => s.deleteStep);
  const addStep = useFlowStore((s) => s.addStep);
  const reorderSteps = useFlowStore((s) => s.reorderSteps);
  const playback = useRecorderStore((s) => s.playback);

  const [editingStep, setEditingStep] = useState<FlowAction | null>(null);
  const [visibleCount, setVisibleCount] = useState(10);
  const autoPlayedRef = useRef(false);

  const editFlowRef = useRef<BottomSheetModal>(null);
  const playbackSheetRef = useRef<BottomSheetModal>(null);
  const editStepRef = useRef<BottomSheetModal>(null);
  const deleteSheetRef = useRef<BottomSheetModal>(null);

  const isActive =
    flow != null && playback.flowId === flow.id && playback.status !== 'idle';

  useEffect(() => {
    if (
      autoplay === '1' &&
      flow &&
      !autoPlayedRef.current &&
      playback.status === 'idle'
    ) {
      autoPlayedRef.current = true;
      void automationEngine.playFlow(flow, { countdownSeconds: 1 });
    }
  }, [autoplay, flow, playback.status]);

  const initialEditValues = useMemo<SaveFlowValues>(
    () => ({
      name: flow?.name ?? '',
      targetAppName: flow?.targetAppName ?? t('recorder.defaultTargetApp'),
      targetPackageName: flow?.targetPackageName ?? '',
      speedMultiplier: flow?.playback.speedMultiplier ?? 1,
      repeatCount: flow?.playback.repeatCount ?? 1,
    }),
    [flow, t]
  );

  const renderStepItem = useCallback<SortableGridRenderItem<FlowAction>>(
    ({ item, index }) => (
      <StepRow
        step={item}
        index={index}
        active={isActive && playback.activeAction?.id === item.id}
        onEdit={() => {
          setEditingStep(item);
          editStepRef.current?.present();
        }}
        onDelete={() => {
          if (flow) deleteStep(flow.id, item.id);
        }}
      />
    ),
    [deleteStep, flow, isActive, playback.activeAction?.id]
  );

  const visibleSteps = useMemo(
    () => (flow ? flow.actions.slice(0, visibleCount) : []),
    [flow, visibleCount]
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!flow || visibleCount >= flow.actions.length) return;
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 240) {
        setVisibleCount((prev) => Math.min(prev + 10, flow.actions.length));
      }
    },
    [flow, visibleCount]
  );

  if (!flow) {
    return (
      <View className="flex-1 bg-canvas items-center justify-center px-6 gap-4">
        <Text className="text-[18px] font-bold text-ink">
          {t('detail.notFound')}
        </Text>
        <PillButton
          label={t('detail.backToFlows')}
          variant="primary"
          fullWidth={false}
          compact
          onPress={() => router.replace('/(tabs)/flows')}
        />
      </View>
    );
  }

  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const duration = formatDurationMs(computeFlowDurationMs(flow));
  const statusLabel = isActive
    ? playback.status === 'countdown'
      ? t('detail.startingIn', { seconds: playback.countdownRemaining })
      : playback.status === 'paused'
        ? t('detail.paused')
        : t('detail.stepProgress', {
            current: playback.currentStepIndex + 1,
            total: playback.totalSteps,
          })
    : `${flow.targetAppName} · ${flow.playback.speedMultiplier}× · ${
        flow.playback.repeatCount === 0 ? '∞' : `${flow.playback.repeatCount}×`
      } · ${duration}`;

  const addWaitStep = () => {
    addStep(flow.id, {
      id: createActionId('wait'),
      type: 'wait',
      timestamp: getNowMs(),
      delayMs: 200,
      durationMs: 1000,
      x: 0.5,
      y: 0.5,
      screenWidth: 1080,
      screenHeight: 2400,
      targetLabel: `${t('actions.wait')} 1.0s`,
    });
  };

  const hasMoreSteps = visibleSteps.length < flow.actions.length;

  return (
    <View className="flex-1 bg-canvas">
      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={100}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: Math.max(insets.bottom, 16) + 104,
          paddingHorizontal: 16,
        }}
      >
        <View className="gap-4 mb-4">
          <ReplayCanvas
            actions={flow.actions}
            isPlaying={isActive && playback.status === 'playing'}
            activeAction={isActive ? playback.activeAction : null}
            statusLabel={statusLabel}
          />

          <View className={`${rowDir} items-center justify-between px-0.5`}>
            <Text className="text-[15px] font-bold text-ink">
              {t('detail.stepsTitle', { count: flow.actions.length })}
            </Text>
            <Pressable
              onPress={addWaitStep}
              className={`px-3 py-1.5 rounded-full bg-well ${rowDir} items-center gap-1`}
            >
              <Plus size={13} color={tokens.accentInk} />
              <Text className="text-[12px] font-semibold text-ink">
                {t('detail.addDelay')}
              </Text>
            </Pressable>
          </View>
        </View>

        <Sortable.Grid
          columns={1}
          customHandle
          dragActivationDelay={0}
          rowGap={10}
          data={visibleSteps}
          keyExtractor={(item) => item.id}
          renderItem={renderStepItem}
          scrollableRef={scrollRef}
          hapticsEnabled
          overDrag="vertical"
          activeItemScale={1.02}
          onDragEnd={({ data }) =>
            reorderSteps(flow.id, [
              ...data,
              ...flow.actions.slice(visibleSteps.length),
            ])
          }
        />

        {hasMoreSteps ? (
          <View className="items-center py-5 gap-1.5">
            <ActivityIndicator size="small" color={tokens.accentInk} />
            <Text className="text-[12px] font-medium text-ink-muted">
              {visibleSteps.length} / {flow.actions.length}
            </Text>
          </View>
        ) : null}
      </Animated.ScrollView>

      <EdgeFadeShadows bottomHeight={120} />

      <FloatingHeader
        title={flow.name}
        leftAction="back"
        onLeftPress={() => router.back()}
        rightSlot={
          <View className="flex-row items-center gap-1.5">
            <Pressable
              accessibilityLabel={t('recorder.editTitle')}
              onPress={() => editFlowRef.current?.present()}
              className="w-10 h-10 rounded-full bg-well items-center justify-center"
            >
              <Pencil size={16} color={tokens.ink} />
            </Pressable>
            <Pressable
              accessibilityLabel={t('flows.deleteRecording')}
              onPress={() => deleteSheetRef.current?.present()}
              className="w-10 h-10 rounded-full bg-danger-tint items-center justify-center"
            >
              <Trash2 size={16} color={tokens.danger} />
            </Pressable>
          </View>
        }
      />

      <View
        pointerEvents="box-none"
        style={[styles.dock, { bottom: Math.max(insets.bottom, 14) + 6 }]}
      >
        <View
          className={`rounded-full bg-floating border border-floating-border p-2 ${rowDir} items-center gap-2`}
          style={tokens.isDark ? styles.darkShadow : styles.lightShadow}
        >
          {isActive &&
          (playback.status === 'playing' || playback.status === 'paused') ? (
            <Pressable
              accessibilityLabel={playback.status === 'paused' ? 'Resume' : 'Pause'}
              onPress={() =>
                playback.status === 'paused'
                  ? void automationEngine.resumePlayback()
                  : void automationEngine.pausePlayback()
              }
              className="w-12 h-12 rounded-full bg-well items-center justify-center"
            >
              {playback.status === 'paused' ? (
                <Play size={18} color={tokens.accentInk} fill={tokens.accentInk} />
              ) : (
                <Pause size={18} color={tokens.ink} />
              )}
            </Pressable>
          ) : (
            <Pressable
              accessibilityLabel={t('detail.replayOptions')}
              onPress={() => playbackSheetRef.current?.present()}
              className="w-12 h-12 rounded-full bg-well items-center justify-center"
            >
              <SlidersHorizontal size={18} color={tokens.ink} />
            </Pressable>
          )}

          <View className="flex-1">
            <PillButton
              label={isActive ? t('detail.stopReplay') : t('detail.replayNow')}
              variant={isActive ? 'danger' : 'primary'}
              disabled={flow.actions.length === 0}
              leftIcon={
                isActive ? (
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
              onPress={() => {
                if (isActive) {
                  void automationEngine.stopPlayback();
                } else {
                  void automationEngine.playFlow(flow);
                }
              }}
            />
          </View>
        </View>
      </View>

      <SaveFlowSheet
        sheetRef={editFlowRef}
        stepCount={flow.actions.length}
        initialValues={initialEditValues}
        title={t('recorder.editTitle')}
        submitLabel={t('recorder.saveChanges')}
        onSubmit={(values) =>
          updateFlow(flow.id, {
            name: values.name,
            targetAppName: values.targetAppName,
            targetPackageName:
              values.targetPackageName || flow.targetPackageName,
            playback: {
              ...flow.playback,
              speedMultiplier: values.speedMultiplier,
              repeatCount: values.repeatCount,
            },
          })
        }
      />

      <PlaybackSheet
        sheetRef={playbackSheetRef}
        initialConfig={flow.playback}
        onStart={(values) => {
          updateFlow(flow.id, { playback: values });
          void automationEngine.playFlow(flow, values);
        }}
      />

      <EditStepSheet
        sheetRef={editStepRef}
        step={editingStep}
        onSave={(stepId, patch) => updateStep(flow.id, stepId, patch)}
      />

      <ConfirmDeleteSheet
        sheetRef={deleteSheetRef}
        title={t('flows.deleteTitle')}
        description={t('flows.deleteDesc', {
          name: flow.name,
          count: flow.actions.length,
        })}
        confirmLabel={t('flows.deleteConfirm')}
        onConfirm={() => {
          if (isActive) void automationEngine.stopPlayback();
          deleteFlow(flow.id);
          router.replace('/(tabs)/flows');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  dock: {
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
