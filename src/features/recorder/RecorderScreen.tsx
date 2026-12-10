import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import {
  Clock,
  CornerUpLeft,
  Home,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react-native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RecorderDock } from '@/features/recorder/components/RecorderDock';
import { SaveFlowSheet } from '@/features/recorder/components/SaveFlowSheet';
import { TouchCapturePad } from '@/features/recorder/components/TouchCapturePad';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { PillButton } from '@/shared/components/PillButton';
import { ACTION_LABELS, useDesignTokens } from '@/shared/constants/theme';
import type { SaveFlowValues } from '@/shared/schemas/flowSchemas';
import { automationEngine } from '@/shared/services/automationEngine';
import { useFlowStore } from '@/shared/store/useFlowStore';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import { useSettingsStore } from '@/shared/store/useSettingsStore';
import type { EngineMode } from '@/shared/types/flow';
import {
  createActionId,
  formatDurationMs,
  getNowMs,
} from '@/shared/utils/formatters';

export function RecorderScreen() {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();

  const permissions = useRecorderStore((s) => s.permissions);
  const recordingState = useRecorderStore((s) => s.recordingState);
  const draftActions = useRecorderStore((s) => s.draftActions);
  const pendingConfirmActions = useRecorderStore((s) => s.pendingConfirmActions);
  const lastError = useRecorderStore((s) => s.lastError);

  const appendDraftAction = useRecorderStore((s) => s.appendDraftAction);
  const removeDraftAction = useRecorderStore((s) => s.removeDraftAction);
  const clearDraftActions = useRecorderStore((s) => s.clearDraftActions);
  const setPendingConfirmActions = useRecorderStore(
    (s) => s.setPendingConfirmActions
  );

  const addFlow = useFlowStore((s) => s.addFlow);
  const defaultSpeed = useSettingsStore((s) => s.defaultSpeedMultiplier);
  const defaultCountdown = useSettingsStore((s) => s.defaultCountdownSeconds);
  const showTouchMarkers = useSettingsStore((s) => s.showTouchMarkers);

  const nativeReady =
    permissions.isNativeAvailable &&
    permissions.accessibilityEnabled &&
    permissions.overlayEnabled;

  const [mode, setMode] = useState<EngineMode>(
    nativeReady ? 'native_android' : 'touch_pad'
  );
  const saveSheetRef = useRef<BottomSheetModal>(null);

  // Opens the save sheet automatically when the user taps Confirm on the Android floating HUD.
  useEffect(() => {
    if (pendingConfirmActions && pendingConfirmActions.length > 0) {
      saveSheetRef.current?.present();
    }
  }, [pendingConfirmActions]);

  const actionsToSave =
    pendingConfirmActions && pendingConfirmActions.length > 0
      ? pendingConfirmActions
      : draftActions;

  const initialFormValues = useMemo<SaveFlowValues>(() => {
    const firstApp = actionsToSave.find((a) => a.type === 'app_launch');
    return {
      name: firstApp?.appName ? `${firstApp.appName} Flow` : 'New Recording',
      targetAppName: firstApp?.appName ?? 'Device Screen',
      speedMultiplier: defaultSpeed,
      repeatCount: 1,
    };
  }, [actionsToSave, defaultSpeed]);

  const addSystemStep = (type: 'back' | 'home' | 'wait', label: string) => {
    if (recordingState !== 'recording') return;
    appendDraftAction({
      id: createActionId(type),
      type,
      timestamp: getNowMs(),
      delayMs: 300,
      durationMs: type === 'wait' ? 1000 : 120,
      x: 0.5,
      y: 0.5,
      screenWidth: 1080,
      screenHeight: 2400,
      targetLabel: label,
    });
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
  };

  const handleConfirm = async () => {
    const captured = await automationEngine.confirmRecording();
    if (captured.length > 0) {
      saveSheetRef.current?.present();
    }
  };

  const handleSave = (values: SaveFlowValues) => {
    const firstLaunch = actionsToSave.find((a) => a.type === 'app_launch');
    const created = addFlow({
      name: values.name,
      targetAppName: values.targetAppName,
      targetPackageName: firstLaunch?.packageName ?? 'com.tapflow.custom',
      actions: actionsToSave,
      playback: {
        speedMultiplier: values.speedMultiplier,
        repeatCount: values.repeatCount,
        loopDelayMs: 700,
        countdownSeconds: defaultCountdown,
        showTouchMarkers,
      },
    });
    setPendingConfirmActions(null);
    clearDraftActions();
    router.replace({ pathname: '/flow/[id]', params: { id: created.id } });
  };

  const handleClose = () => {
    if (recordingState !== 'idle') {
      void automationEngine.cancelRecording();
    }
    setPendingConfirmActions(null);
    router.back();
  };

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: Math.max(insets.bottom, 16) + 104,
          paddingHorizontal: 16,
          gap: 14,
        }}
      >
        <View className="flex-row gap-2">
          <Pressable
            onPress={() => setMode('native_android')}
            className={`flex-1 h-11 rounded-full flex-row items-center justify-center gap-2 ${
              mode === 'native_android'
                ? 'bg-accent'
                : 'bg-card border border-border-subtle'
            }`}
          >
            <Smartphone
              size={16}
              color={mode === 'native_android' ? tokens.onAccent : tokens.ink}
            />
            <Text
              className={`text-[13px] font-semibold ${
                mode === 'native_android' ? 'text-on-accent' : 'text-ink'
              }`}
            >
              Device Apps
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setMode('touch_pad')}
            className={`flex-1 h-11 rounded-full flex-row items-center justify-center gap-2 ${
              mode === 'touch_pad'
                ? 'bg-accent'
                : 'bg-card border border-border-subtle'
            }`}
          >
            <ShieldCheck
              size={16}
              color={mode === 'touch_pad' ? tokens.onAccent : tokens.ink}
            />
            <Text
              className={`text-[13px] font-semibold ${
                mode === 'touch_pad' ? 'text-on-accent' : 'text-ink'
              }`}
            >
              Touch Pad
            </Text>
          </Pressable>
        </View>

        {lastError ? (
          <View className="rounded-[14px] bg-danger-tint px-3.5 py-2.5">
            <Text className="text-[12px] font-medium text-danger">
              {lastError}
            </Text>
          </View>
        ) : null}

        {mode === 'native_android' ? (
          <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-3.5">
            <Text className="text-[16px] font-bold text-ink">
              Cross-App Floating HUD
            </Text>
            <Text className="text-[13px] font-sans text-ink-secondary leading-[19px]">
              Tap Start below to minimize TapFlow and show the floating control
              bar over other apps. Open any app, perform your actions, then tap
              Confirm on the floating bar.
            </Text>
            {!nativeReady ? (
              <PillButton
                label="Open Permissions in Settings"
                variant="secondary"
                compact
                onPress={() => router.push('/(tabs)/settings')}
              />
            ) : null}
          </View>
        ) : (
          <>
            <TouchCapturePad
              actions={draftActions}
              isRecording={recordingState === 'recording'}
              onCapture={appendDraftAction}
            />

            <View className="flex-row gap-2">
              <Pressable
                disabled={recordingState !== 'recording'}
                onPress={() => addSystemStep('back', 'Back')}
                className={`flex-1 h-10 rounded-full bg-card border border-border-subtle flex-row items-center justify-center gap-1.5 ${
                  recordingState !== 'recording' ? 'opacity-40' : ''
                }`}
              >
                <CornerUpLeft size={14} color={tokens.ink} />
                <Text className="text-[12px] font-semibold text-ink">Back</Text>
              </Pressable>

              <Pressable
                disabled={recordingState !== 'recording'}
                onPress={() => addSystemStep('home', 'Home')}
                className={`flex-1 h-10 rounded-full bg-card border border-border-subtle flex-row items-center justify-center gap-1.5 ${
                  recordingState !== 'recording' ? 'opacity-40' : ''
                }`}
              >
                <Home size={14} color={tokens.ink} />
                <Text className="text-[12px] font-semibold text-ink">Home</Text>
              </Pressable>

              <Pressable
                disabled={recordingState !== 'recording'}
                onPress={() => addSystemStep('wait', 'Delay 1.0s')}
                className={`flex-1 h-10 rounded-full bg-card border border-border-subtle flex-row items-center justify-center gap-1.5 ${
                  recordingState !== 'recording' ? 'opacity-40' : ''
                }`}
              >
                <Clock size={14} color={tokens.accentInk} />
                <Text className="text-[12px] font-semibold text-ink">+1s</Text>
              </Pressable>
            </View>
          </>
        )}

        <View className="bg-card border border-border-subtle rounded-[22px] p-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-[14px] font-bold text-ink">
              Captured Steps ({draftActions.length})
            </Text>
            {draftActions.length > 0 ? (
              <Pressable
                onPress={clearDraftActions}
                className="flex-row items-center gap-1"
              >
                <RotateCcw size={13} color={tokens.inkMuted} />
                <Text className="text-[12px] font-medium text-ink-muted">
                  Clear
                </Text>
              </Pressable>
            ) : null}
          </View>

          {draftActions.length === 0 ? (
            <Text className="text-[13px] font-sans text-ink-muted py-2 text-center">
              No steps recorded yet.
            </Text>
          ) : (
            <View className="gap-2">
              {draftActions.map((step, idx) => (
                <View
                  key={step.id}
                  className="flex-row items-center justify-between bg-well rounded-[14px] px-3.5 py-2.5"
                >
                  <View className="flex-1 mr-2">
                    <Text numberOfLines={1} className="text-[13px] font-semibold text-ink">
                      {idx + 1}. {step.targetLabel ?? ACTION_LABELS[step.type]}
                    </Text>
                    <Text className="text-[11px] font-sans text-ink-muted">
                      {ACTION_LABELS[step.type]} · +{formatDurationMs(step.delayMs)}
                    </Text>
                  </View>
                  <Pressable onPress={() => removeDraftAction(step.id)} hitSlop={8}>
                    <Trash2 size={15} color={tokens.danger} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <EdgeFadeShadows bottomHeight={120} />

      <FloatingHeader
        title="Record"
        subtitle={
          recordingState === 'recording'
            ? `${draftActions.length} steps captured`
            : recordingState === 'paused'
              ? 'Paused'
              : undefined
        }
        leftAction="close"
        onLeftPress={handleClose}
        onConfirmPress={() => void handleConfirm()}
        confirmDisabled={draftActions.length === 0}
      />

      <RecorderDock
        recordingState={recordingState}
        mode={mode}
        stepCount={draftActions.length}
        onStart={() => void automationEngine.startRecording(mode)}
        onPauseResume={() =>
          recordingState === 'paused'
            ? void automationEngine.resumeRecording()
            : void automationEngine.pauseRecording()
        }
        onConfirm={() => void handleConfirm()}
        onCancel={() => void automationEngine.cancelRecording()}
      />

      <SaveFlowSheet
        sheetRef={saveSheetRef}
        stepCount={actionsToSave.length}
        initialValues={initialFormValues}
        onSubmit={handleSave}
        onDismiss={() => setPendingConfirmActions(null)}
      />
    </View>
  );
}
