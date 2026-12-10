import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { TapFlowAccessibility } from '@modules/tapflow-accessibility';
import i18n from '@/shared/i18n';
import { useFlowStore } from '@/shared/store/useFlowStore';
import { useRecorderStore } from '@/shared/store/useRecorderStore';
import { useSettingsStore } from '@/shared/store/useSettingsStore';
import type {
  AutomationFlow,
  EngineMode,
  FlowAction,
  NativePermissionStatus,
  PlaybackConfig,
} from '@/shared/types/flow';

let listenersBound = false;
let cancelPadReplay = false;
let pausePadReplay = false;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Polls pause/cancel flags in short slices so Stop responds immediately mid-delay.
async function waitInterruptible(ms: number): Promise<boolean> {
  let elapsed = 0;
  while (elapsed < ms) {
    if (cancelPadReplay) return false;
    while (pausePadReplay && !cancelPadReplay) {
      await sleep(80);
    }
    if (cancelPadReplay) return false;
    const chunk = Math.min(45, ms - elapsed);
    await sleep(chunk);
    elapsed += chunk;
  }
  return !cancelPadReplay;
}

function pulseHaptic(kind: 'light' | 'medium' | 'success' = 'light') {
  if (!useSettingsStore.getState().hapticsEnabled || Platform.OS === 'web') {
    return;
  }
  if (kind === 'success') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } else if (kind === 'medium') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

export const automationEngine = {
  async refreshPermissions(): Promise<NativePermissionStatus> {
    const status = await TapFlowAccessibility.getPermissionStatus();
    useRecorderStore.getState().setPermissions(status);
    return status;
  },

  // Subscribes once to events emitted from the Kotlin AccessibilityService and HUD.
  registerNativeListeners(): void {
    if (listenersBound || !TapFlowAccessibility.isAvailable()) return;
    listenersBound = true;

    TapFlowAccessibility.addListener('onActionCaptured', (action) => {
      useRecorderStore.getState().appendDraftAction(action as FlowAction);
    });

    TapFlowAccessibility.addListener('onRecordingStateChanged', (event) => {
      useRecorderStore
        .getState()
        .setRecordingState(event.state, 'native_android');
    });

    TapFlowAccessibility.addListener('onRecordingConfirmed', (event) => {
      const store = useRecorderStore.getState();
      store.setRecordingState('idle', 'native_android');
      if (event.actions.length > 0) {
        store.setPendingConfirmActions(event.actions as FlowAction[]);
        store.openRecorder();
      }
      pulseHaptic('success');
    });

    TapFlowAccessibility.addListener('onPlaybackProgress', (event) => {
      const store = useRecorderStore.getState();
      const flow = useFlowStore
        .getState()
        .flows.find((f) => f.id === store.playback.flowId);
      store.updatePlayback({
        status: 'playing',
        currentStepIndex: event.stepIndex,
        totalSteps: event.totalSteps,
        currentLoop: event.loop,
        totalLoops: event.totalLoops,
        activeAction: flow?.actions[event.stepIndex] ?? null,
      });
    });

    TapFlowAccessibility.addListener('onPlaybackCompleted', (event) => {
      const store = useRecorderStore.getState();
      const flow = useFlowStore
        .getState()
        .flows.find((f) => f.id === store.playback.flowId);
      if (flow) {
        useFlowStore.getState().recordRun({
          flowId: flow.id,
          flowName: flow.name,
          targetAppName: flow.targetAppName,
          startedAt: Date.now() - Math.round(event.durationMs),
          durationMs: Math.round(event.durationMs),
          executedSteps: event.executedSteps,
          completedLoops: event.completedLoops,
          speedMultiplier: flow.playback.speedMultiplier,
          status: event.status,
        });
      }
      store.resetPlayback();
      pulseHaptic('success');
    });

    TapFlowAccessibility.addListener('onPlaybackError', (event) => {
      const store = useRecorderStore.getState();
      store.setLastError(event.message);
      store.resetPlayback();
    });
  },

  openAccessibilitySettings: () => TapFlowAccessibility.openAccessibilitySettings(),
  openOverlaySettings: () => TapFlowAccessibility.openOverlaySettings(),

  async startRecording(mode: EngineMode, forceMinimize = false): Promise<boolean> {
    const store = useRecorderStore.getState();
    store.clearDraftActions();
    store.setLastError(null);

    if (mode === 'native_android') {
      const perms = await this.refreshPermissions();
      if (!perms.isNativeAvailable || !perms.accessibilityEnabled || !perms.overlayEnabled) {
        store.setLastError(i18n.t('errors.permissionsRequired'));
        return false;
      }
      const minimize = forceMinimize || useSettingsStore.getState().minimizeOnRecord;
      const ok = await TapFlowAccessibility.startRecording(minimize);
      if (ok) {
        store.setRecordingState('recording', 'native_android');
        pulseHaptic('medium');
      }
      return ok;
    }

    store.setRecordingState('recording', 'touch_pad');
    pulseHaptic('medium');
    return true;
  },

  async pauseRecording(): Promise<void> {
    const store = useRecorderStore.getState();
    if (store.recordingMode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.pauseRecording();
    }
    store.setRecordingState('paused');
  },

  async resumeRecording(): Promise<void> {
    const store = useRecorderStore.getState();
    if (store.recordingMode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.resumeRecording();
    }
    store.setRecordingState('recording');
  },

  async confirmRecording(): Promise<FlowAction[]> {
    const store = useRecorderStore.getState();
    let captured = store.draftActions;
    if (store.recordingMode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      const nativeActions = await TapFlowAccessibility.confirmRecording();
      if (nativeActions.length > 0) {
        captured = nativeActions as FlowAction[];
      }
    }
    store.setRecordingState('idle');
    if (captured.length > 0) {
      store.setPendingConfirmActions(captured);
      pulseHaptic('success');
    }
    return captured;
  },

  async cancelRecording(): Promise<void> {
    const store = useRecorderStore.getState();
    if (store.recordingMode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.cancelRecording();
    }
    store.clearDraftActions();
  },

  async playFlow(
    flow: AutomationFlow,
    overrideConfig?: Partial<PlaybackConfig>,
    preferredMode?: EngineMode
  ): Promise<void> {
    if (flow.actions.length === 0) return;
    await this.stopPlayback();

    const config: PlaybackConfig = { ...flow.playback, ...overrideConfig };
    const perms = await this.refreshPermissions();
    const canRunNative =
      Platform.OS === 'android' &&
      perms.isNativeAvailable &&
      perms.accessibilityEnabled;

    const mode: EngineMode =
      preferredMode === 'touch_pad'
        ? 'touch_pad'
        : canRunNative
          ? 'native_android'
          : 'touch_pad';

    const store = useRecorderStore.getState();
    store.setLastError(null);

    if (config.countdownSeconds > 0) {
      cancelPadReplay = false;
      for (let sec = config.countdownSeconds; sec > 0; sec -= 1) {
        store.updatePlayback({
          status: 'countdown',
          flowId: flow.id,
          flowName: flow.name,
          countdownRemaining: sec,
          totalSteps: flow.actions.length,
          totalLoops: config.repeatCount,
          mode,
        });
        pulseHaptic('light');
        if (!(await waitInterruptible(1000))) {
          store.resetPlayback();
          return;
        }
      }
    }

    if (mode === 'native_android') {
      store.updatePlayback({
        status: 'playing',
        flowId: flow.id,
        flowName: flow.name,
        countdownRemaining: 0,
        currentStepIndex: 0,
        totalSteps: flow.actions.length,
        currentLoop: 1,
        totalLoops: config.repeatCount,
        activeAction: flow.actions[0],
        mode: 'native_android',
      });
      await TapFlowAccessibility.startPlayback(flow.actions, {
        speedMultiplier: config.speedMultiplier,
        repeatCount: config.repeatCount,
        loopDelayMs: config.loopDelayMs,
        showTouchMarkers: config.showTouchMarkers,
      });
      return;
    }

    // Fallback visual replay loop when running in Expo Go, iOS, or preview mode.
    cancelPadReplay = false;
    pausePadReplay = false;
    const startedAt = Date.now();
    const totalLoops = config.repeatCount <= 0 ? 50 : config.repeatCount;
    let completedLoops = 0;
    let executedSteps = 0;

    store.updatePlayback({
      status: 'playing',
      flowId: flow.id,
      flowName: flow.name,
      countdownRemaining: 0,
      currentStepIndex: 0,
      totalSteps: flow.actions.length,
      currentLoop: 1,
      totalLoops: config.repeatCount,
      activeAction: null,
      mode: 'touch_pad',
    });

    for (let loop = 1; loop <= totalLoops; loop += 1) {
      if (cancelPadReplay) break;

      for (let i = 0; i < flow.actions.length; i += 1) {
        const action = flow.actions[i];
        const delayMs = Math.max(120, Math.round(action.delayMs / config.speedMultiplier));
        if (!(await waitInterruptible(delayMs))) break;

        store.updatePlayback({
          status: 'playing',
          currentStepIndex: i,
          totalSteps: flow.actions.length,
          currentLoop: loop,
          totalLoops: config.repeatCount,
          activeAction: action,
        });
        pulseHaptic('light');

        const stepDuration = Math.max(240, Math.round(action.durationMs / config.speedMultiplier));
        if (!(await waitInterruptible(stepDuration))) break;
        executedSteps += 1;
      }

      if (cancelPadReplay) break;
      completedLoops += 1;

      if (loop < totalLoops && config.loopDelayMs > 0) {
        const gap = Math.max(180, Math.round(config.loopDelayMs / config.speedMultiplier));
        if (!(await waitInterruptible(gap))) break;
      }
    }

    useFlowStore.getState().recordRun({
      flowId: flow.id,
      flowName: flow.name,
      targetAppName: flow.targetAppName,
      startedAt,
      durationMs: Math.max(250, Date.now() - startedAt),
      executedSteps,
      completedLoops,
      speedMultiplier: config.speedMultiplier,
      status: cancelPadReplay ? 'stopped' : 'completed',
    });

    store.resetPlayback();
    pulseHaptic('success');
  },

  async pausePlayback(): Promise<void> {
    const store = useRecorderStore.getState();
    pausePadReplay = true;
    if (store.playback.mode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.pausePlayback();
    }
    store.updatePlayback({ status: 'paused' });
  },

  async resumePlayback(): Promise<void> {
    const store = useRecorderStore.getState();
    pausePadReplay = false;
    if (store.playback.mode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.resumePlayback();
    }
    store.updatePlayback({ status: 'playing' });
  },

  async stopPlayback(): Promise<void> {
    const store = useRecorderStore.getState();
    cancelPadReplay = true;
    pausePadReplay = false;
    if (store.playback.mode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.stopPlayback();
    }
    store.resetPlayback();
  },
};
