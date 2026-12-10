import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';
import { TapFlowAccessibility } from '@modules/tapflow-accessibility';
import { SANDBOX_APPS } from '@/constants/seedData';
import { useFlowStore } from '@/store/useFlowStore';
import { useRecorderStore } from '@/store/useRecorderStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import type {
  AutomationFlow,
  EngineMode,
  FlowAction,
  NativePermissionStatus,
  PlaybackConfig,
} from '@/types/flow';

let nativeListenersRegistered = false;
let sandboxCancelFlag = false;
let sandboxPausedFlag = false;
let sandboxStartTimestamp = 0;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitInterruptible(ms: number): Promise<boolean> {
  const step = 45;
  let elapsed = 0;
  while (elapsed < ms) {
    if (sandboxCancelFlag) return false;
    while (sandboxPausedFlag && !sandboxCancelFlag) {
      await sleep(80);
    }
    if (sandboxCancelFlag) return false;
    const chunk = Math.min(step, ms - elapsed);
    await sleep(chunk);
    elapsed += chunk;
  }
  return !sandboxCancelFlag;
}

function triggerHaptic(style: 'light' | 'medium' | 'success' = 'light') {
  if (!useSettingsStore.getState().hapticsEnabled || Platform.OS === 'web') {
    return;
  }
  if (style === 'success') {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } else if (style === 'medium') {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } else {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
}

export const automationEngine = {
  async refreshPermissions(): Promise<NativePermissionStatus> {
    const status = await TapFlowAccessibility.getPermissionStatus();
    useRecorderStore.getState().setPermissions(status);
    if (
      status.isNativeAvailable &&
      status.accessibilityEnabled &&
      status.overlayEnabled
    ) {
      useSettingsStore.getState().setPreferredEngineMode('native_android');
    }
    return status;
  },

  registerNativeListeners(): void {
    if (nativeListenersRegistered || !TapFlowAccessibility.isAvailable()) {
      return;
    }
    nativeListenersRegistered = true;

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
      }
      triggerHaptic('success');
    });

    TapFlowAccessibility.addListener('onPlaybackProgress', (event) => {
      const store = useRecorderStore.getState();
      const flow = useFlowStore
        .getState()
        .flows.find((f) => f.id === store.playback.flowId);
      const activeAction = flow?.actions[event.stepIndex] ?? null;
      store.updatePlayback({
        status: 'playing',
        currentStepIndex: event.stepIndex,
        totalSteps: event.totalSteps,
        currentLoop: event.loop,
        totalLoops: event.totalLoops,
        activeAction,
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
          category: flow.category,
          startedAt: Date.now() - Math.round(event.durationMs),
          durationMs: Math.round(event.durationMs),
          executedSteps: event.executedSteps,
          completedLoops: event.completedLoops,
          speedMultiplier: flow.playback.speedMultiplier,
          status: event.status,
          mode: 'native_android',
        });
      }
      store.resetPlayback();
      triggerHaptic('success');
    });

    TapFlowAccessibility.addListener('onPlaybackError', (event) => {
      const store = useRecorderStore.getState();
      store.setLastError(event.message);
      store.resetPlayback();
    });
  },

  async openAccessibilitySettings(): Promise<boolean> {
    return TapFlowAccessibility.openAccessibilitySettings();
  },

  async openOverlaySettings(): Promise<boolean> {
    return TapFlowAccessibility.openOverlaySettings();
  },

  async startRecording(mode: EngineMode): Promise<boolean> {
    const store = useRecorderStore.getState();
    store.clearDraftActions();
    store.setLastError(null);

    if (mode === 'native_android') {
      const perms = await this.refreshPermissions();
      if (!perms.isNativeAvailable || !perms.accessibilityEnabled || !perms.overlayEnabled) {
        store.setLastError(
          'Enable Accessibility Service and Floating Overlay permission to record across apps.'
        );
        return false;
      }
      const minimize = useSettingsStore.getState().minimizeOnRecord;
      const started = await TapFlowAccessibility.startRecording(minimize);
      if (started) {
        store.setRecordingState('recording', 'native_android');
        triggerHaptic('medium');
      }
      return started;
    }

    store.setRecordingState('recording', 'interactive_sandbox');
    triggerHaptic('medium');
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
    let captured: FlowAction[] = store.draftActions;
    if (store.recordingMode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      const nativeActions = await TapFlowAccessibility.confirmRecording();
      if (nativeActions.length > 0) {
        captured = nativeActions as FlowAction[];
      }
    }
    store.setRecordingState('idle');
    if (captured.length > 0) {
      store.setPendingConfirmActions(captured);
      triggerHaptic('success');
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

    const config: PlaybackConfig = {
      ...flow.playback,
      ...overrideConfig,
    };

    const perms = await this.refreshPermissions();
    const canRunNative =
      Platform.OS === 'android' &&
      perms.isNativeAvailable &&
      perms.accessibilityEnabled;

    const mode: EngineMode =
      preferredMode === 'interactive_sandbox'
        ? 'interactive_sandbox'
        : canRunNative
          ? 'native_android'
          : 'interactive_sandbox';

    const store = useRecorderStore.getState();
    store.setLastError(null);

    if (config.countdownSeconds > 0) {
      for (let sec = config.countdownSeconds; sec > 0; sec -= 1) {
        sandboxCancelFlag = false;
        store.updatePlayback({
          status: 'countdown',
          flowId: flow.id,
          flowName: flow.name,
          countdownRemaining: sec,
          totalSteps: flow.actions.length,
          totalLoops: config.repeatCount,
          mode,
        });
        triggerHaptic('light');
        const ok = await waitInterruptible(1000);
        if (!ok) {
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

    // Interactive Sandbox live gesture replay runner
    sandboxCancelFlag = false;
    sandboxPausedFlag = false;
    sandboxStartTimestamp = Date.now();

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
      mode: 'interactive_sandbox',
    });

    for (let loop = 1; loop <= totalLoops; loop += 1) {
      if (sandboxCancelFlag) break;

      for (let idx = 0; idx < flow.actions.length; idx += 1) {
        const action = flow.actions[idx];
        const scaledDelay = Math.max(
          140,
          Math.round(action.delayMs / config.speedMultiplier)
        );
        const delayOk = await waitInterruptible(scaledDelay);
        if (!delayOk) break;

        if (action.type === 'app_launch' && action.packageName) {
          const matchedApp = SANDBOX_APPS.find(
            (a) =>
              a.packageName === action.packageName ||
              a.appName.toLowerCase() === (action.appName ?? '').toLowerCase()
          );
          if (matchedApp) {
            store.setActiveSandboxApp(matchedApp);
          }
        }

        store.updatePlayback({
          status: 'playing',
          currentStepIndex: idx,
          totalSteps: flow.actions.length,
          currentLoop: loop,
          totalLoops: config.repeatCount,
          activeAction: action,
        });
        triggerHaptic('light');

        const actionDuration = Math.max(
          260,
          Math.round(action.durationMs / config.speedMultiplier)
        );
        const execOk = await waitInterruptible(actionDuration);
        if (!execOk) break;
        executedSteps += 1;
      }

      if (sandboxCancelFlag) break;
      completedLoops += 1;

      if (loop < totalLoops && config.loopDelayMs > 0) {
        const loopOk = await waitInterruptible(
          Math.max(200, Math.round(config.loopDelayMs / config.speedMultiplier))
        );
        if (!loopOk) break;
      }
    }

    const durationMs = Math.max(300, Date.now() - sandboxStartTimestamp);
    useFlowStore.getState().recordRun({
      flowId: flow.id,
      flowName: flow.name,
      targetAppName: flow.targetAppName,
      category: flow.category,
      startedAt: sandboxStartTimestamp,
      durationMs,
      executedSteps,
      completedLoops,
      speedMultiplier: config.speedMultiplier,
      status: sandboxCancelFlag ? 'stopped' : 'completed',
      mode: 'interactive_sandbox',
    });

    store.resetPlayback();
    triggerHaptic('success');
  },

  async pausePlayback(): Promise<void> {
    const store = useRecorderStore.getState();
    sandboxPausedFlag = true;
    if (store.playback.mode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.pausePlayback();
    }
    store.updatePlayback({ status: 'paused' });
  },

  async resumePlayback(): Promise<void> {
    const store = useRecorderStore.getState();
    sandboxPausedFlag = false;
    if (store.playback.mode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.resumePlayback();
    }
    store.updatePlayback({ status: 'playing' });
  },

  async stopPlayback(): Promise<void> {
    const store = useRecorderStore.getState();
    sandboxCancelFlag = true;
    sandboxPausedFlag = false;
    if (store.playback.mode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.stopPlayback();
    }
    store.resetPlayback();
  },
};
