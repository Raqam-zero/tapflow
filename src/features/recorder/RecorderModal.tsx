import { zodResolver } from '@hookform/resolvers/zod';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { ShieldCheck, Smartphone } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Modal,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CapturedStepsCard } from '@/features/recorder/components/CapturedStepsCard';
import { RecorderDetailsForm } from '@/features/recorder/components/RecorderDetailsForm';
import { RecorderDock } from '@/features/recorder/components/RecorderDock';
import { TouchCapturePad } from '@/features/recorder/components/TouchCapturePad';
import { AppPickerModal } from '@/shared/components/AppPickerModal';
import { EdgeFadeShadows } from '@/shared/components/EdgeFadeShadows';
import {
  FloatingHeader,
  useFloatingHeaderOffset,
} from '@/shared/components/FloatingHeader';
import { PillButton } from '@/shared/components/PillButton';
import { ScalePressable } from '@/shared/components/ScalePressable';
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
import {
  saveFlowSchema,
  type SaveFlowValues,
} from '@/shared/schemas/flowSchemas';
import { automationEngine } from '@/shared/services/automationEngine';
import { useFlowStore } from '@/shared/store/useFlowStore';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import { useSettingsStore } from '@/shared/store/useSettingsStore';
import type { EngineMode } from '@/shared/types/flow';
import { createActionId, getNowMs } from '@/shared/utils/formatters';

export function RecorderModal() {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const topOffset = useFloatingHeaderOffset();
  const scrollRef = useAnimatedRef<Animated.ScrollView>();

  const isRecorderOpen = useRecorderStore((s) => s.isRecorderOpen);
  const closeRecorder = useRecorderStore((s) => s.closeRecorder);
  const permissions = useRecorderStore((s) => s.permissions);
  const recordingState = useRecorderStore((s) => s.recordingState);
  const draftActions = useRecorderStore((s) => s.draftActions);
  const pendingConfirmActions = useRecorderStore((s) => s.pendingConfirmActions);
  const lastError = useRecorderStore((s) => s.lastError);

  const appendDraftAction = useRecorderStore((s) => s.appendDraftAction);
  const removeDraftAction = useRecorderStore((s) => s.removeDraftAction);
  const reorderDraftActions = useRecorderStore((s) => s.reorderDraftActions);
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
  const [visibleStepsCount, setVisibleStepsCount] = useState(10);
  const [launchPickerOpen, setLaunchPickerOpen] = useState(false);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (visibleStepsCount >= draftActions.length) return;
      const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
      if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 240) {
        setVisibleStepsCount((prev) => Math.min(prev + 10, draftActions.length));
      }
    },
    [draftActions.length, visibleStepsCount]
  );

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<SaveFlowValues>({
    resolver: zodResolver(saveFlowSchema),
    defaultValues: {
      name: t('recorder.defaultFlowName'),
      targetAppName: t('recorder.defaultTargetApp'),
      targetPackageName: '',
      speedMultiplier: defaultSpeed,
      repeatCount: 1,
    },
  });

  // Syncs actions captured from the Android floating HUD into the inline draft list.
  useEffect(() => {
    if (isRecorderOpen && pendingConfirmActions && pendingConfirmActions.length > 0) {
      reorderDraftActions(pendingConfirmActions);
      const firstApp = pendingConfirmActions.find((a) => a.type === 'app_launch');
      reset({
        name: firstApp?.appName ?? t('recorder.defaultFlowName'),
        targetAppName: firstApp?.appName ?? t('recorder.defaultTargetApp'),
        targetPackageName: firstApp?.packageName ?? '',
        speedMultiplier: defaultSpeed,
        repeatCount: 1,
      });
      setPendingConfirmActions(null);
    }
  }, [
    defaultSpeed,
    isRecorderOpen,
    pendingConfirmActions,
    reorderDraftActions,
    reset,
    setPendingConfirmActions,
    t,
  ]);

  // Resets inline form defaults each time the recorder opens cleanly.
  useEffect(() => {
    if (isRecorderOpen && draftActions.length === 0) {
      reset({
        name: t('recorder.defaultFlowName'),
        targetAppName: t('recorder.defaultTargetApp'),
        targetPackageName: '',
        speedMultiplier: defaultSpeed,
        repeatCount: 1,
      });
    }
  }, [defaultSpeed, draftActions.length, isRecorderOpen, reset, t]);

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

  const handleSave = async (values: SaveFlowValues) => {
    const captured =
      recordingState !== 'idle'
        ? await automationEngine.confirmRecording()
        : draftActions;
    const rawSteps = captured.length > 0 ? captured : draftActions;
    if (rawSteps.length === 0) return;

    const firstLaunch = rawSteps.find((a) => a.type === 'app_launch');
    const resolvedPackage =
      values.targetPackageName ||
      firstLaunch?.packageName ||
      'com.tapflow.custom';

    // Automatically prepend an app_launch step if the user picked an installed app.
    const needsLaunchPrefix =
      resolvedPackage !== 'com.tapflow.custom' &&
      rawSteps[0]?.packageName !== resolvedPackage;

    const stepsToSave = needsLaunchPrefix
      ? [
          {
            id: createActionId('launch'),
            type: 'app_launch' as const,
            timestamp: getNowMs(),
            delayMs: 250,
            durationMs: 400,
            x: 0.5,
            y: 0.5,
            screenWidth: 1080,
            screenHeight: 2400,
            packageName: resolvedPackage,
            appName: values.targetAppName,
            targetLabel: `${t('actions.app_launch')} ${values.targetAppName}`,
          },
          ...rawSteps,
        ]
      : rawSteps;

    const created = addFlow({
      name: values.name,
      targetAppName: values.targetAppName,
      targetPackageName: resolvedPackage,
      actions: stepsToSave,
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
    closeRecorder();
    router.push({ pathname: '/flow/[id]', params: { id: created.id } });
  };

  const triggerConfirm = () => {
    void handleSubmit((values) => {
      void handleSave(values);
    })();
  };

  const handleClose = () => {
    if (recordingState !== 'idle') {
      void automationEngine.cancelRecording();
    }
    setPendingConfirmActions(null);
    closeRecorder();
  };

  const rowDir = isRTL ? 'flex-row-reverse' : 'flex-row';
  const textAlign = isRTL ? 'text-right' : 'text-left';

  return (
    <Modal
      visible={isRecorderOpen}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <GestureHandlerRootView
        style={[styles.root, { backgroundColor: tokens.canvas }]}
      >
        <View className="flex-1 bg-canvas">
          <Animated.ScrollView
            ref={scrollRef}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScroll={handleScroll}
            scrollEventThrottle={100}
            contentContainerStyle={{
              paddingTop: topOffset,
              paddingBottom: Math.max(insets.bottom, 16) + 104,
              paddingHorizontal: 16,
              gap: 14,
            }}
          >
            {/* Compact segmented mode switcher */}
            <View className={`${rowDir} bg-well rounded-full p-1 gap-1`}>
              <ScalePressable
                scaleTo={0.96}
                containerClassName="flex-1"
                onPress={() => setMode('native_android')}
                className={`h-10 rounded-full ${rowDir} items-center justify-center gap-2 ${
                  mode === 'native_android' ? 'bg-accent' : 'bg-transparent'
                }`}
              >
                <Smartphone
                  size={15}
                  color={
                    mode === 'native_android'
                      ? tokens.onAccent
                      : tokens.inkSecondary
                  }
                />
                <Text
                  className={`text-[13px] font-semibold ${
                    mode === 'native_android'
                      ? 'text-on-accent'
                      : 'text-ink-secondary'
                  }`}
                >
                  {t('recorder.deviceApps')}
                </Text>
              </ScalePressable>

              <ScalePressable
                scaleTo={0.96}
                containerClassName="flex-1"
                onPress={() => setMode('touch_pad')}
                className={`h-10 rounded-full ${rowDir} items-center justify-center gap-2 ${
                  mode === 'touch_pad' ? 'bg-accent' : 'bg-transparent'
                }`}
              >
                <ShieldCheck
                  size={15}
                  color={
                    mode === 'touch_pad' ? tokens.onAccent : tokens.inkSecondary
                  }
                />
                <Text
                  className={`text-[13px] font-semibold ${
                    mode === 'touch_pad' ? 'text-on-accent' : 'text-ink-secondary'
                  }`}
                >
                  {t('recorder.touchPad')}
                </Text>
              </ScalePressable>
            </View>

            {lastError ? (
              <View className="rounded-[14px] bg-danger-tint px-3.5 py-2.5">
                <Text className={`text-[12px] font-medium text-danger ${textAlign}`}>
                  {lastError}
                </Text>
              </View>
            ) : null}

            {mode === 'native_android' ? (
              <View className="bg-card rounded-[24px] p-5 gap-3.5">
                <Text className={`text-[16px] font-bold text-ink ${textAlign}`}>
                  {t('recorder.hudTitle')}
                </Text>
                <Text
                  className={`text-[13px] font-sans text-ink-secondary leading-[21px] ${textAlign}`}
                >
                  {t('recorder.hudDesc')}
                </Text>
                {!nativeReady ? (
                  <PillButton
                    label={t('recorder.openPermissions')}
                    variant="secondary"
                    compact
                    onPress={() => {
                      closeRecorder();
                      router.push('/(tabs)/settings');
                    }}
                  />
                ) : (
                  <PillButton
                    label={t('recorder.launchAppRecord')}
                    variant="secondary"
                    compact
                    leftIcon={<Smartphone size={15} color={tokens.accentInk} />}
                    onPress={() => setLaunchPickerOpen(true)}
                  />
                )}
              </View>
            ) : (
              <TouchCapturePad
                actions={draftActions}
                isRecording={recordingState === 'recording'}
                onCapture={appendDraftAction}
                onSystemStep={addSystemStep}
              />
            )}

            <RecorderDetailsForm
              control={control}
              errors={errors}
              setValue={setValue}
            />

            <CapturedStepsCard
              steps={draftActions}
              visibleCount={visibleStepsCount}
              scrollRef={scrollRef}
              onReorder={reorderDraftActions}
              onRemove={removeDraftAction}
              onClear={() => {
                clearDraftActions();
                setVisibleStepsCount(10);
              }}
            />
          </Animated.ScrollView>

          <EdgeFadeShadows bottomHeight={120} />

          <FloatingHeader
            title={t('recorder.title')}
            leftAction="close"
            onLeftPress={handleClose}
            onConfirmPress={triggerConfirm}
            confirmDisabled={draftActions.length === 0}
          />

          <RecorderDock
            recordingState={recordingState}
            mode={mode}
            stepCount={draftActions.length}
            onStart={() =>
              void automationEngine.startRecording(mode, {
                forceMinimize: mode === 'native_android',
              })
            }
            onPauseResume={() =>
              recordingState === 'paused'
                ? void automationEngine.resumeRecording()
                : void automationEngine.pauseRecording()
            }
            onConfirm={triggerConfirm}
            onCancel={() => void automationEngine.cancelRecording()}
          />

          <AppPickerModal
            visible={launchPickerOpen}
            onClose={() => setLaunchPickerOpen(false)}
            onSelect={(app) => {
              setLaunchPickerOpen(false);
              closeRecorder();
              void automationEngine.startRecording('native_android', {
                forceMinimize: true,
                targetPackageName: app.packageName,
                targetAppName: app.appName,
              });
            }}
          />
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
