import {
  BottomSheetModalProvider,
  type BottomSheetModal,
} from '@gorhom/bottom-sheet';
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
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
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
import { useDesignTokens } from '@/shared/constants/theme';
import { useAppI18n } from '@/shared/i18n';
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

export function RecorderModal() {
  const insets = useSafeAreaInsets();
  const tokens = useDesignTokens();
  const { t, isRTL } = useAppI18n();
  const topOffset = useFloatingHeaderOffset();

  const isRecorderOpen = useRecorderStore((s) => s.isRecorderOpen);
  const closeRecorder = useRecorderStore((s) => s.closeRecorder);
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

  // Opens the save sheet when the user confirms recording from the Android floating HUD.
  useEffect(() => {
    if (isRecorderOpen && pendingConfirmActions && pendingConfirmActions.length > 0) {
      saveSheetRef.current?.present();
    }
  }, [isRecorderOpen, pendingConfirmActions]);

  const actionsToSave =
    pendingConfirmActions && pendingConfirmActions.length > 0
      ? pendingConfirmActions
      : draftActions;

  const initialFormValues = useMemo<SaveFlowValues>(() => {
    const firstApp = actionsToSave.find((a) => a.type === 'app_launch');
    return {
      name: firstApp?.appName ?? t('recorder.defaultFlowName'),
      targetAppName: firstApp?.appName ?? t('recorder.defaultTargetApp'),
      speedMultiplier: defaultSpeed,
      repeatCount: 1,
    };
  }, [actionsToSave, defaultSpeed, t]);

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
    closeRecorder();
    router.push({ pathname: '/flow/[id]', params: { id: created.id } });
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
      animationType="slide"
      presentationStyle="pageSheet"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      {/* Dedicated root provider inside RN Modal so detached bottom sheets render above the modal window. */}
      <GestureHandlerRootView
        style={[styles.root, { backgroundColor: tokens.canvas }]}
      >
        <BottomSheetModalProvider>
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
              <View className={`${rowDir} gap-2`}>
                <Pressable
                  onPress={() => setMode('native_android')}
                  className={`flex-1 h-11 rounded-full ${rowDir} items-center justify-center gap-2 ${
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
                    {t('recorder.deviceApps')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setMode('touch_pad')}
                  className={`flex-1 h-11 rounded-full ${rowDir} items-center justify-center gap-2 ${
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
                    {t('recorder.touchPad')}
                  </Text>
                </Pressable>
              </View>

              {lastError ? (
                <View className="rounded-[14px] bg-danger-tint px-3.5 py-2.5">
                  <Text className={`text-[12px] font-medium text-danger ${textAlign}`}>
                    {lastError}
                  </Text>
                </View>
              ) : null}

              {mode === 'native_android' ? (
                <View className="bg-card border border-border-subtle rounded-[24px] p-5 gap-3.5">
                  <Text className={`text-[16px] font-bold text-ink ${textAlign}`}>
                    {t('recorder.hudTitle')}
                  </Text>
                  <Text className={`text-[13px] font-sans text-ink-secondary leading-[21px] ${textAlign}`}>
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
                  ) : null}
                </View>
              ) : (
                <>
                  <TouchCapturePad
                    actions={draftActions}
                    isRecording={recordingState === 'recording'}
                    onCapture={appendDraftAction}
                  />

                  <View className={`${rowDir} gap-2`}>
                    <Pressable
                      disabled={recordingState !== 'recording'}
                      onPress={() => addSystemStep('back', t('actions.back'))}
                      className={`flex-1 h-10 rounded-full bg-card border border-border-subtle ${rowDir} items-center justify-center gap-1.5 ${
                        recordingState !== 'recording' ? 'opacity-40' : ''
                      }`}
                    >
                      <CornerUpLeft size={14} color={tokens.ink} />
                      <Text className="text-[12px] font-semibold text-ink">
                        {t('recorder.back')}
                      </Text>
                    </Pressable>

                    <Pressable
                      disabled={recordingState !== 'recording'}
                      onPress={() => addSystemStep('home', t('actions.home'))}
                      className={`flex-1 h-10 rounded-full bg-card border border-border-subtle ${rowDir} items-center justify-center gap-1.5 ${
                        recordingState !== 'recording' ? 'opacity-40' : ''
                      }`}
                    >
                      <Home size={14} color={tokens.ink} />
                      <Text className="text-[12px] font-semibold text-ink">
                        {t('recorder.home')}
                      </Text>
                    </Pressable>

                    <Pressable
                      disabled={recordingState !== 'recording'}
                      onPress={() => addSystemStep('wait', `${t('actions.wait')} 1s`)}
                      className={`flex-1 h-10 rounded-full bg-card border border-border-subtle ${rowDir} items-center justify-center gap-1.5 ${
                        recordingState !== 'recording' ? 'opacity-40' : ''
                      }`}
                    >
                      <Clock size={14} color={tokens.accentInk} />
                      <Text className="text-[12px] font-semibold text-ink">
                        {t('recorder.delay1s')}
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}

              <View className="bg-card border border-border-subtle rounded-[22px] p-4">
                <View className={`${rowDir} items-center justify-between mb-3`}>
                  <Text className="text-[14px] font-bold text-ink">
                    {t('recorder.capturedSteps', { count: draftActions.length })}
                  </Text>
                  {draftActions.length > 0 ? (
                    <Pressable
                      onPress={clearDraftActions}
                      className={`${rowDir} items-center gap-1`}
                    >
                      <RotateCcw size={13} color={tokens.inkMuted} />
                      <Text className="text-[12px] font-medium text-ink-muted">
                        {t('recorder.clear')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                {draftActions.length === 0 ? (
                  <Text className="text-[13px] font-sans text-ink-muted py-2 text-center">
                    {t('recorder.noSteps')}
                  </Text>
                ) : (
                  <View className="gap-2">
                    {draftActions.map((step, idx) => (
                      <View
                        key={step.id}
                        className={`${rowDir} items-center justify-between bg-well rounded-[14px] px-3.5 py-2.5`}
                      >
                        <View className="flex-1 mx-2">
                          <Text
                            numberOfLines={1}
                            className={`text-[13px] font-semibold text-ink ${textAlign}`}
                          >
                            {idx + 1}. {step.targetLabel ?? t(`actions.${step.type}`)}
                          </Text>
                          <Text
                            className={`text-[11px] font-sans text-ink-muted ${textAlign}`}
                          >
                            {t(`actions.${step.type}`)} · +{formatDurationMs(step.delayMs)}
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
              title={t('recorder.title')}
              subtitle={
                recordingState === 'recording'
                  ? t('recorder.stepsCaptured', { count: draftActions.length })
                  : recordingState === 'paused'
                    ? t('recorder.paused')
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
        </BottomSheetModalProvider>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
