import * as Haptics from 'expo-haptics';
import { Platform, Share } from 'react-native';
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

export interface StartRecordingParams {
  forceMinimize?: boolean;
  targetPackageName?: string;
  targetAppName?: string;
}

let listenersBound = false;
let cancelPadReplay = false;
let pausePadReplay = false;
let schedulerTimer: ReturnType<typeof setInterval> | null = null;
let pendingQueue: AutomationFlow[] = [];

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

    TapFlowAccessibility.addListener('onAppTriggerFired', (event) => {
      const flow = useFlowStore
        .getState()
        .flows.find((f) => f.id === event.flowId);
      if (flow) {
        useRecorderStore.getState().updatePlayback({
          status: 'playing',
          flowId: flow.id,
          flowName: flow.name,
          countdownRemaining: 0,
          currentStepIndex: 0,
          totalSteps: flow.actions.length,
          currentLoop: 1,
          totalLoops: flow.playback.repeatCount,
          activeAction: flow.actions[0] ?? null,
          mode: 'native_android',
        });
      }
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

      if (event.status === 'completed' && pendingQueue.length > 0) {
        const nextFlow = pendingQueue.shift();
        if (nextFlow) {
          setTimeout(() => {
            void this.playFlow(nextFlow, { countdownSeconds: 0 });
          }, 500);
        }
      } else if (event.status === 'stopped') {
        pendingQueue = [];
      }
    });

    TapFlowAccessibility.addListener('onPlaybackError', (event) => {
      const store = useRecorderStore.getState();
      pendingQueue = [];
      store.setLastError(event.message);
      store.resetPlayback();
    });
  },

  async syncAppTriggers(): Promise<void> {
    if (!TapFlowAccessibility.isAvailable()) return;
    const settings = useSettingsStore.getState();
    const flows = useFlowStore.getState().flows;
    const triggers = flows
      .filter((f) => f.trigger?.enabled && Boolean(f.trigger.packageName) && f.actions.length > 0)
      .map((f) => ({
        flowId: f.id,
        packageName: f.trigger!.packageName,
        actions: f.actions,
        options: {
          speedMultiplier: f.playback.speedMultiplier,
          repeatCount: f.playback.repeatCount,
          repeatMode: f.playback.repeatMode ?? (f.playback.repeatCount === 0 ? 'infinite' : 'count'),
          repeatDurationMinutes: f.playback.repeatDurationMinutes ?? 0,
          loopDelayMs: f.playback.loopDelayMs,
          showTouchMarkers: f.playback.showTouchMarkers,
          smartMode: settings.recordingMode === 'smart',
          onCompleteAction: f.playback.onCompleteAction ?? settings.defaultOnComplete,
        },
      }));
    await TapFlowAccessibility.syncAppTriggers(triggers);
  },

  // Polls scheduled flows while TapFlow is active and triggers due recordings.
  startSchedulerLoop(): void {
    if (schedulerTimer) return;
    schedulerTimer = setInterval(() => {
      const recState = useRecorderStore.getState();
      if (recState.recordingState !== 'idle' || recState.playback.status !== 'idle') {
        return;
      }
      const now = Date.now();
      const flows = useFlowStore.getState().flows;
      for (const flow of flows) {
        const sched = flow.schedule;
        if (!sched?.enabled || flow.actions.length === 0) continue;
        if (sched.nextRunAt && sched.nextRunAt <= now) {
          if (sched.mode === 'daily') {
            const nextDate = new Date(sched.nextRunAt);
            nextDate.setDate(nextDate.getDate() + 1);
            useFlowStore.getState().updateFlow(flow.id, {
              schedule: { ...sched, nextRunAt: nextDate.getTime() },
            });
          } else {
            useFlowStore.getState().updateFlow(flow.id, {
              schedule: { ...sched, enabled: false, nextRunAt: null },
            });
          }
          void this.playFlow(flow, { countdownSeconds: 1 });
          break;
        }
      }
    }, 4000);
  },

  stopSchedulerLoop(): void {
    if (schedulerTimer) {
      clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
  },

  openAccessibilitySettings: () => TapFlowAccessibility.openAccessibilitySettings(),
  openOverlaySettings: () => TapFlowAccessibility.openOverlaySettings(),

  async startRecording(
    mode: EngineMode,
    optionsOrForceMinimize: boolean | StartRecordingParams = false
  ): Promise<boolean> {
    const store = useRecorderStore.getState();
    store.clearDraftActions();
    store.setLastError(null);

    const opts: StartRecordingParams =
      typeof optionsOrForceMinimize === 'boolean'
        ? { forceMinimize: optionsOrForceMinimize }
        : optionsOrForceMinimize;

    if (mode === 'native_android') {
      const perms = await this.refreshPermissions();
      if (!perms.isNativeAvailable || !perms.accessibilityEnabled || !perms.overlayEnabled) {
        store.setLastError(i18n.t('errors.permissionsRequired'));
        return false;
      }
      const settings = useSettingsStore.getState();
      const minimize = Boolean(opts.forceMinimize) || settings.minimizeOnRecord;
      const ok = await TapFlowAccessibility.startRecordingWithOptions({
        minimizeApp: minimize,
        targetPackageName: opts.targetPackageName ?? null,
        targetAppName: opts.targetAppName ?? null,
        smartMode: settings.recordingMode === 'smart',
        recordClicks: settings.recordClicks,
        recordScrolls: settings.recordScrolls,
        recordText: settings.recordText,
        recordDelays: settings.recordDelays,
      });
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

  async playFlowQueue(flows: AutomationFlow[]): Promise<void> {
    const valid = flows.filter((f) => f.actions.length > 0);
    if (valid.length === 0) return;
    pendingQueue = valid.slice(1);
    await this.playFlow(valid[0]);
  },

  async playFlow(
    flow: AutomationFlow,
    overrideConfig?: Partial<PlaybackConfig>,
    preferredMode?: EngineMode
  ): Promise<void> {
    if (flow.actions.length === 0) return;
    await this.stopPlayback(false);

    const settings = useSettingsStore.getState();
    const config: PlaybackConfig = {
      ...flow.playback,
      ...overrideConfig,
    };
    const repeatMode =
      config.repeatMode ?? (config.repeatCount === 0 ? 'infinite' : 'count');
    const repeatDurationMinutes = config.repeatDurationMinutes ?? 0;
    const onCompleteAction =
      config.onCompleteAction ?? settings.defaultOnComplete ?? 'return_app';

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
          totalLoops: repeatMode === 'count' ? config.repeatCount : 0,
          mode,
        });
        pulseHaptic('light');
        if (!(await waitInterruptible(1000))) {
          store.resetPlayback();
          pendingQueue = [];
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
        totalLoops: repeatMode === 'count' ? config.repeatCount : 0,
        activeAction: flow.actions[0],
        mode: 'native_android',
      });
      await TapFlowAccessibility.startPlayback(flow.actions, {
        speedMultiplier: config.speedMultiplier,
        repeatCount: config.repeatCount,
        repeatMode,
        repeatDurationMinutes,
        loopDelayMs: config.loopDelayMs,
        showTouchMarkers: config.showTouchMarkers,
        smartMode: settings.recordingMode === 'smart',
        onCompleteAction: pendingQueue.length > 0 ? 'stay' : onCompleteAction,
      });
      return;
    }

    // Fallback visual replay loop when running in Expo Go, iOS, or preview mode.
    cancelPadReplay = false;
    pausePadReplay = false;
    const startedAt = Date.now();
    const deadlineMs =
      repeatMode === 'duration' && repeatDurationMinutes > 0
        ? startedAt + repeatDurationMinutes * 60_000
        : Number.MAX_SAFE_INTEGER;
    const totalLoops =
      repeatMode === 'infinite' || repeatMode === 'duration'
        ? 50
        : Math.max(1, config.repeatCount);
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
      totalLoops: repeatMode === 'count' ? config.repeatCount : 0,
      activeAction: null,
      mode: 'touch_pad',
    });

    for (let loop = 1; loop <= totalLoops; loop += 1) {
      if (cancelPadReplay || Date.now() >= deadlineMs) break;

      for (let i = 0; i < flow.actions.length; i += 1) {
        if (cancelPadReplay || Date.now() >= deadlineMs) break;
        const action = flow.actions[i];
        const delayMs = Math.max(120, Math.round(action.delayMs / config.speedMultiplier));
        if (!(await waitInterruptible(delayMs))) break;

        store.updatePlayback({
          status: 'playing',
          currentStepIndex: i,
          totalSteps: flow.actions.length,
          currentLoop: loop,
          totalLoops: repeatMode === 'count' ? config.repeatCount : 0,
          activeAction: action,
        });
        pulseHaptic('light');

        const stepDuration = Math.max(240, Math.round(action.durationMs / config.speedMultiplier));
        if (!(await waitInterruptible(stepDuration))) break;
        executedSteps += 1;
      }

      if (cancelPadReplay) break;
      completedLoops += 1;

      if (loop < totalLoops && Date.now() < deadlineMs && config.loopDelayMs > 0) {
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

    if (!cancelPadReplay && pendingQueue.length > 0) {
      const next = pendingQueue.shift();
      if (next) {
        await this.playFlow(next, { countdownSeconds: 0 }, preferredMode);
      }
    } else if (cancelPadReplay) {
      pendingQueue = [];
    }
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

  async stopPlayback(clearQueue = true): Promise<void> {
    const store = useRecorderStore.getState();
    if (clearQueue) {
      pendingQueue = [];
    }
    cancelPadReplay = true;
    pausePadReplay = false;
    if (store.playback.mode === 'native_android' && TapFlowAccessibility.isAvailable()) {
      await TapFlowAccessibility.stopPlayback();
    }
    store.resetPlayback();
  },

  async shareFlowScript(flow: AutomationFlow): Promise<void> {
    const payload = JSON.stringify(
      {
        format: 'tapflow-script-v1',
        name: flow.name,
        targetAppName: flow.targetAppName,
        targetPackageName: flow.targetPackageName,
        playback: flow.playback,
        actions: flow.actions,
      },
      null,
      2
    );
    await Share.share({
      title: `${flow.name}.tapflow.json`,
      message: payload,
    });
  },
};
