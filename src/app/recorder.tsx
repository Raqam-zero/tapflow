import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Check,
  CircleDot,
  Clock,
  CornerUpLeft,
  Home,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EdgeFadeShadows } from '@/components/layout/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/components/layout/FloatingHeader';
import { InteractiveStage } from '@/components/recorder/InteractiveStage';
import { PermissionsSheet } from '@/components/sheets/PermissionsSheet';
import { SaveRecordingSheet } from '@/components/sheets/SaveRecordingSheet';
import { SuccessSheet } from '@/components/sheets/SuccessSheet';
import { ActionIconBadge } from '@/components/ui/ActionIconBadge';
import { Chip } from '@/components/ui/Chip';
import { PillButton } from '@/components/ui/PillButton';
import { SANDBOX_APPS } from '@/constants/seedData';
import { ACTION_TYPE_LABELS, useDesignTokens } from '@/constants/theme';
import type { SaveFlowFormValues } from '@/schemas/flowSchemas';
import { automationEngine } from '@/services/automationEngine';
import { useFlowStore } from '@/store/useFlowStore';
import { useRecorderStore } from '@/store/useRecorderStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type {
  EngineMode,
  FlowCategory,
  SandboxAppTarget,
} from '@/types/flow';
import {
  createActionId,
  formatDurationMs,
  getNowMs,
} from '@/utils/formatters';

export default function RecorderScreen() {
  const params = useLocalSearchParams<{
    category?: FlowCategory;
    appId?: string;
    speed?: string;
    repeat?: string;
  }>();

  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const topOffset = useFloatingHeaderOffset();

  const permissions = useRecorderStore((s) => s.permissions);
  const recordingState = useRecorderStore((s) => s.recordingState);
  const draftActions = useRecorderStore((s) => s.draftActions);
  const pendingConfirmActions = useRecorderStore((s) => s.pendingConfirmActions);
  const activeSandboxApp = useRecorderStore((s) => s.activeSandboxApp);
  const lastError = useRecorderStore((s) => s.lastError);

  const setActiveSandboxApp = useRecorderStore((s) => s.setActiveSandboxApp);
  const appendDraftAction = useRecorderStore((s) => s.appendDraftAction);
  const removeDraftAction = useRecorderStore((s) => s.removeDraftAction);
  const clearDraftActions = useRecorderStore((s) => s.clearDraftActions);
  const setPendingConfirmActions = useRecorderStore(
    (s) => s.setPendingConfirmActions
  );

  const addFlow = useFlowStore((s) => s.addFlow);
  const defaultSpeed = useSettingsStore((s) => s.defaultSpeedMultiplier);
  const defaultCountdown = useSettingsStore((s) => s.defaultCountdownSeconds);
  const defaultLoopDelay = useSettingsStore((s) => s.defaultLoopDelayMs);
  const showTouchMarkers = useSettingsStore((s) => s.showTouchMarkers);

  const isNativeReady =
    permissions.isNativeAvailable &&
    permissions.accessibilityEnabled &&
    permissions.overlayEnabled;

  const [mode, setMode] = useState<EngineMode>(
    isNativeReady ? 'native_android' : 'interactive_sandbox'
  );
  const [savedFlowId, setSavedFlowId] = useState<string | null>(null);
  const [savedFlowName, setSavedFlowName] = useState<string>('');

  const saveSheetRef = useRef<BottomSheetModal>(null);
  const successSheetRef = useRef<BottomSheetModal>(null);
  const permissionsSheetRef = useRef<BottomSheetModal>(null);

  // Sync wizard preselected app if navigated from /wizard
  useEffect(() => {
    if (params.appId) {
      const found = SANDBOX_APPS.find((a) => a.id === params.appId);
      if (found) setActiveSandboxApp(found);
    }
  }, [params.appId, setActiveSandboxApp]);

  // Open SaveRecordingSheet automatically when user taps Confirm on Android Floating HUD
  useEffect(() => {
    if (pendingConfirmActions && pendingConfirmActions.length > 0) {
      saveSheetRef.current?.present();
    }
  }, [pendingConfirmActions]);

  const actionsToSave =
    pendingConfirmActions && pendingConfirmActions.length > 0
      ? pendingConfirmActions
      : draftActions;

  const handleSelectSandboxApp = (app: SandboxAppTarget) => {
    setActiveSandboxApp(app);
    if (recordingState === 'recording') {
      const now = getNowMs();
      const prev = draftActions[draftActions.length - 1];
      const delayMs = prev ? Math.min(4000, Math.max(200, now - prev.timestamp)) : 250;
      appendDraftAction({
        id: createActionId('launch'),
        type: 'app_launch',
        timestamp: now,
        delayMs,
        durationMs: 550,
        x: 0.5,
        y: 0.5,
        screenWidth: 1080,
        screenHeight: 2400,
        packageName: app.packageName,
        appName: app.appName,
        targetLabel: `Open ${app.appName}`,
      });
      if (Platform.OS !== 'web') {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    }
  };

  const handleInjectSystemAction = (
    type: 'back' | 'home' | 'wait',
    label: string
  ) => {
    if (recordingState !== 'recording') return;
    const now = Date.now();
    appendDraftAction({
      id: createActionId(type),
      type,
      timestamp: now,
      delayMs: 300,
      durationMs: type === 'wait' ? 1000 : 120,
      x: 0.5,
      y: 0.5,
      screenWidth: 1080,
      screenHeight: 2400,
      packageName: activeSandboxApp.packageName,
      appName: activeSandboxApp.appName,
      targetLabel: label,
    });
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
  };

  const handleStartRecording = async () => {
    await automationEngine.startRecording(mode);
    if (mode === 'interactive_sandbox') {
      const now = Date.now();
      appendDraftAction({
        id: createActionId('launch'),
        type: 'app_launch',
        timestamp: now,
        delayMs: 250,
        durationMs: 550,
        x: 0.5,
        y: 0.5,
        screenWidth: 1080,
        screenHeight: 2400,
        packageName: activeSandboxApp.packageName,
        appName: activeSandboxApp.appName,
        targetLabel: `Open ${activeSandboxApp.appName}`,
      });
    }
  };

  const handleConfirmRecording = async () => {
    const captured = await automationEngine.confirmRecording();
    if (captured.length > 0) {
      saveSheetRef.current?.present();
    }
  };

  const handleSaveFormSubmit = (values: SaveFlowFormValues) => {
    const created = addFlow({
      name: values.name,
      category: values.category,
      targetAppName: values.targetAppName,
      targetPackageName:
        values.targetPackageName || activeSandboxApp.packageName,
      notes: values.notes,
      actions: actionsToSave,
      playback: {
        speedMultiplier: values.speedMultiplier,
        repeatCount: values.repeatCount,
        loopDelayMs: values.loopDelayMs,
        countdownSeconds: defaultCountdown,
        showTouchMarkers,
      },
      recordedWith: mode,
    });

    setSavedFlowId(created.id);
    setSavedFlowName(created.name);
    setPendingConfirmActions(null);
    clearDraftActions();
    setTimeout(() => successSheetRef.current?.present(), 220);
  };

  const handleClose = () => {
    if (recordingState !== 'idle') {
      void automationEngine.cancelRecording();
    }
    setPendingConfirmActions(null);
    router.back();
  };

  const firstLaunchAction = actionsToSave.find((a) => a.type === 'app_launch');
  const initialFlowFormValues: Partial<SaveFlowFormValues> = {
    name: `${firstLaunchAction?.appName ?? activeSandboxApp.appName} Macro`,
    category: params.category ?? activeSandboxApp.category,
    targetAppName: firstLaunchAction?.appName ?? activeSandboxApp.appName,
    targetPackageName:
      firstLaunchAction?.packageName ?? activeSandboxApp.packageName,
    speedMultiplier: params.speed ? Number(params.speed) : defaultSpeed,
    repeatCount: params.repeat ? Number(params.repeat) : 1,
    loopDelayMs: defaultLoopDelay,
  };

  const bottomDockReserve = Math.max(insets.bottom, 16) + 104;

  return (
    <View className="flex-1 bg-canvas">
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: topOffset,
          paddingBottom: bottomDockReserve,
          paddingHorizontal: 16,
          gap: 14,
        }}
      >
        {/* Recording Mode Selector */}
        <View className="flex-row gap-2">
          <Chip
            label="Interactive Stage"
            selected={mode === 'interactive_sandbox'}
            leftIcon={
              <Sparkles
                size={14}
                color={
                  mode === 'interactive_sandbox'
                    ? tokens.onAccent
                    : tokens.accentInk
                }
              />
            }
            onPress={() => setMode('interactive_sandbox')}
          />
          <Chip
            label="Device Apps (Android)"
            selected={mode === 'native_android'}
            leftIcon={
              <Smartphone
                size={14}
                color={
                  mode === 'native_android'
                    ? tokens.onAccent
                    : tokens.inkSecondary
                }
              />
            }
            onPress={() => setMode('native_android')}
          />
        </View>

        {lastError ? (
          <View className="rounded-[14px] bg-danger-tint px-3.5 py-2.5">
            <Text className="text-[12px] font-medium text-danger">
              {lastError}
            </Text>
          </View>
        ) : null}

        {mode === 'native_android' ? (
          /* Native Cross-App Android Recording Panel */
          <View className="bg-card border border-border-subtle rounded-[20px] p-5 gap-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2.5">
                <View className="w-10 h-10 rounded-full bg-accent-tint items-center justify-center">
                  <ShieldCheck size={20} color={tokens.accentInk} />
                </View>
                <View>
                  <Text className="text-[15px] font-semibold text-ink">
                    Cross-App Floating HUD
                  </Text>
                  <Text className="text-[12px] font-sans text-ink-muted">
                    Leave TapFlow, open any app & confirm on HUD
                  </Text>
                </View>
              </View>
            </View>

            <View className="gap-2">
              <View className="flex-row items-center justify-between rounded-[12px] bg-well px-3.5 py-2.5">
                <Text className="text-[13px] font-medium text-ink">
                  1. Android Accessibility Service
                </Text>
                <Text
                  className={`text-[12px] font-bold-italic ${
                    permissions.accessibilityEnabled
                      ? 'text-success'
                      : 'text-warning'
                  }`}
                >
                  {permissions.accessibilityEnabled ? 'Ready' : 'Required'}
                </Text>
              </View>
              <View className="flex-row items-center justify-between rounded-[12px] bg-well px-3.5 py-2.5">
                <Text className="text-[13px] font-medium text-ink">
                  2. Draw Over Other Apps HUD
                </Text>
                <Text
                  className={`text-[12px] font-bold-italic ${
                    permissions.overlayEnabled ? 'text-success' : 'text-warning'
                  }`}
                >
                  {permissions.overlayEnabled ? 'Ready' : 'Required'}
                </Text>
              </View>
            </View>

            {!isNativeReady ? (
              <PillButton
                label="Configure Android Permissions"
                variant="secondary"
                compact
                onPress={() => permissionsSheetRef.current?.present()}
              />
            ) : null}
          </View>
        ) : (
          /* Interactive Gesture Capture Stage */
          <>
            {/* App Switcher Pills — tapping during recording captures app_launch */}
            <View className="gap-2">
              <View className="flex-row items-center justify-between px-0.5">
                <Text className="text-[12px] font-semibold uppercase tracking-wider text-ink-secondary">
                  {recordingState === 'recording'
                    ? 'Tap App to Record App Switch'
                    : 'Target App Stage'}
                </Text>
                <Text className="text-[12px] font-bold-italic text-accent-ink">
                  {draftActions.length} captured
                </Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.appRow}
                className="-mx-4 px-4"
              >
                {SANDBOX_APPS.map((app) => (
                  <Chip
                    key={app.id}
                    label={app.appName}
                    selected={activeSandboxApp.id === app.id}
                    onPress={() => handleSelectSandboxApp(app)}
                  />
                ))}
              </ScrollView>
            </View>

            {/* Live Touch Capture Phone Canvas */}
            <InteractiveStage
              activeApp={activeSandboxApp}
              actions={draftActions}
              isRecording={recordingState === 'recording'}
              isPlaying={false}
              onCaptureAction={appendDraftAction}
              height={320}
            />

            {/* Quick System Action Buttons while Recording */}
            <View className="flex-row gap-2">
              <Pressable
                disabled={recordingState !== 'recording'}
                onPress={() => handleInjectSystemAction('back', 'Press Back')}
                className={`flex-1 h-10 rounded-full bg-card border border-border-subtle flex-row items-center justify-center gap-1.5 ${
                  recordingState !== 'recording' ? 'opacity-45' : 'active:opacity-80'
                }`}
              >
                <CornerUpLeft size={14} color={tokens.ink} />
                <Text className="text-[12px] font-semibold text-ink">Back</Text>
              </Pressable>

              <Pressable
                disabled={recordingState !== 'recording'}
                onPress={() => handleInjectSystemAction('home', 'Go Home')}
                className={`flex-1 h-10 rounded-full bg-card border border-border-subtle flex-row items-center justify-center gap-1.5 ${
                  recordingState !== 'recording' ? 'opacity-45' : 'active:opacity-80'
                }`}
              >
                <Home size={14} color={tokens.ink} />
                <Text className="text-[12px] font-semibold text-ink">Home</Text>
              </Pressable>

              <Pressable
                disabled={recordingState !== 'recording'}
                onPress={() => handleInjectSystemAction('wait', 'Wait 1.0s')}
                className={`flex-1 h-10 rounded-full bg-card border border-border-subtle flex-row items-center justify-center gap-1.5 ${
                  recordingState !== 'recording' ? 'opacity-45' : 'active:opacity-80'
                }`}
              >
                <Clock size={14} color={tokens.accentInk} />
                <Text className="text-[12px] font-semibold text-ink">
                  +1s Wait
                </Text>
              </Pressable>
            </View>
          </>
        )}

        {/* Live Captured Timeline Preview */}
        <View className="bg-card border border-border-subtle rounded-[20px] p-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-[14px] font-semibold text-ink">
              Captured Sequence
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
            <Text className="text-[13px] font-sans text-ink-muted py-3 text-center">
              Press Start Recording, then tap, hold, swipe, or switch apps. Hit
              Confirm when ready.
            </Text>
          ) : (
            <View className="gap-2">
              {draftActions.map((act, idx) => (
                <View
                  key={act.id}
                  className="flex-row items-center gap-2.5 bg-well rounded-[14px] px-3 py-2.5"
                >
                  <ActionIconBadge type={act.type} size="sm" />
                  <View className="flex-1">
                    <Text
                      numberOfLines={1}
                      className="text-[13px] font-semibold text-ink"
                    >
                      {idx + 1}. {act.targetLabel ?? ACTION_TYPE_LABELS[act.type]}
                    </Text>
                    <Text className="text-[11px] font-sans text-ink-muted">
                      {ACTION_TYPE_LABELS[act.type]} · +
                      {formatDurationMs(act.delayMs)}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => removeDraftAction(act.id)}
                    hitSlop={8}
                    className="w-7 h-7 rounded-full items-center justify-center"
                  >
                    <Trash2 size={14} color={tokens.danger} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      <EdgeFadeShadows bottomHeight={124} />

      <FloatingHeader
        variant="subscreen"
        leftIcon="close"
        title="Record Flow"
        subtitle={
          recordingState === 'recording'
            ? `Capturing · ${draftActions.length} steps`
            : recordingState === 'paused'
              ? 'Recording Paused'
              : 'Tap, swipe & confirm'
        }
        onLeftPress={handleClose}
        onConfirmPress={() => void handleConfirmRecording()}
        confirmDisabled={draftActions.length === 0}
      />

      {/* Floating Bottom Recorder Control Dock */}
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
          {recordingState === 'idle' ? (
            <View className="flex-1">
              <PillButton
                label={
                  mode === 'native_android'
                    ? 'Launch Floating HUD & Record'
                    : 'Start Recording Gestures'
                }
                variant="primary"
                leftIcon={
                  <CircleDot
                    size={18}
                    color={tokens.onAccent}
                    strokeWidth={2.5}
                  />
                }
                onPress={() => void handleStartRecording()}
              />
            </View>
          ) : (
            <>
              <Pressable
                accessibilityLabel={
                  recordingState === 'paused'
                    ? 'Resume recording'
                    : 'Pause recording'
                }
                onPress={() =>
                  recordingState === 'paused'
                    ? void automationEngine.resumeRecording()
                    : void automationEngine.pauseRecording()
                }
                className="w-12 h-12 rounded-full bg-well items-center justify-center active:opacity-80"
              >
                {recordingState === 'paused' ? (
                  <Play size={18} color={tokens.accentInk} fill={tokens.accentInk} />
                ) : (
                  <Pause size={18} color={tokens.ink} />
                )}
              </Pressable>

              <View className="flex-1">
                <PillButton
                  label={`Confirm Recording (${draftActions.length})`}
                  variant="primary"
                  disabled={draftActions.length === 0}
                  leftIcon={
                    <Check
                      size={18}
                      color={tokens.onAccent}
                      strokeWidth={2.6}
                    />
                  }
                  onPress={() => void handleConfirmRecording()}
                />
              </View>

              <Pressable
                accessibilityLabel="Discard recording"
                onPress={() => void automationEngine.cancelRecording()}
                className="w-12 h-12 rounded-full bg-danger-tint items-center justify-center active:opacity-80"
              >
                <Trash2 size={18} color={tokens.danger} />
              </Pressable>
            </>
          )}
        </View>
      </View>

      <SaveRecordingSheet
        sheetRef={saveSheetRef}
        stepCount={actionsToSave.length}
        initialValues={initialFlowFormValues}
        onSubmitValues={handleSaveFormSubmit}
        onDismiss={() => setPendingConfirmActions(null)}
      />

      <SuccessSheet
        sheetRef={successSheetRef}
        title="Flow Confirmed & Saved"
        description={`"${savedFlowName}" is ready to replay your exact gestures anytime.`}
        primaryLabel="Replay Flow Now"
        onPrimaryPress={() => {
          if (savedFlowId) {
            router.replace({
              pathname: '/flow/[id]',
              params: { id: savedFlowId, autoplay: '1' },
            });
          } else {
            router.back();
          }
        }}
        secondaryLabel="Back to Library"
        onSecondaryPress={() => router.replace('/(tabs)/flows')}
      />

      <PermissionsSheet sheetRef={permissionsSheetRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  appRow: {
    gap: 8,
    paddingRight: 20,
  },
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
