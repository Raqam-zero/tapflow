import { create } from 'zustand';
import { SANDBOX_APPS } from '@/constants/seedData';
import type {
  ActivePlaybackState,
  EngineMode,
  FlowAction,
  NativePermissionStatus,
  SandboxAppTarget,
} from '@/types/flow';

interface RecorderStoreState {
  permissions: NativePermissionStatus;
  recordingState: 'idle' | 'recording' | 'paused';
  recordingMode: EngineMode;
  recordingStartedAt: number | null;
  draftActions: FlowAction[];
  pendingConfirmActions: FlowAction[] | null;
  activeSandboxApp: SandboxAppTarget;
  playback: ActivePlaybackState;
  lastError: string | null;

  setPermissions: (status: NativePermissionStatus) => void;
  setActiveSandboxApp: (app: SandboxAppTarget) => void;
  setRecordingState: (state: 'idle' | 'recording' | 'paused', mode?: EngineMode) => void;
  appendDraftAction: (action: FlowAction) => void;
  removeDraftAction: (actionId: string) => void;
  clearDraftActions: () => void;
  setPendingConfirmActions: (actions: FlowAction[] | null) => void;
  updatePlayback: (patch: Partial<ActivePlaybackState>) => void;
  resetPlayback: () => void;
  setLastError: (message: string | null) => void;
}

const INITIAL_PLAYBACK: ActivePlaybackState = {
  status: 'idle',
  flowId: null,
  flowName: null,
  countdownRemaining: 0,
  currentStepIndex: -1,
  totalSteps: 0,
  currentLoop: 0,
  totalLoops: 1,
  activeAction: null,
  mode: 'interactive_sandbox',
};

export const useRecorderStore = create<RecorderStoreState>((set) => ({
  permissions: {
    accessibilityEnabled: false,
    overlayEnabled: false,
    isNativeAvailable: false,
    apiLevel: 0,
  },
  recordingState: 'idle',
  recordingMode: 'interactive_sandbox',
  recordingStartedAt: null,
  draftActions: [],
  pendingConfirmActions: null,
  activeSandboxApp: SANDBOX_APPS[0],
  playback: INITIAL_PLAYBACK,
  lastError: null,

  setPermissions: (permissions) => set({ permissions }),

  setActiveSandboxApp: (activeSandboxApp) => set({ activeSandboxApp }),

  setRecordingState: (recordingState, mode) =>
    set((state) => ({
      recordingState,
      recordingMode: mode ?? state.recordingMode,
      recordingStartedAt:
        recordingState === 'recording'
          ? state.recordingStartedAt ?? Date.now()
          : recordingState === 'idle'
            ? null
            : state.recordingStartedAt,
    })),

  appendDraftAction: (action) =>
    set((state) => ({
      draftActions: [...state.draftActions, action],
    })),

  removeDraftAction: (actionId) =>
    set((state) => ({
      draftActions: state.draftActions.filter((a) => a.id !== actionId),
    })),

  clearDraftActions: () =>
    set({
      draftActions: [],
      recordingStartedAt: null,
      recordingState: 'idle',
    }),

  setPendingConfirmActions: (pendingConfirmActions) =>
    set({ pendingConfirmActions }),

  updatePlayback: (patch) =>
    set((state) => ({
      playback: { ...state.playback, ...patch },
    })),

  resetPlayback: () => set({ playback: INITIAL_PLAYBACK }),

  setLastError: (lastError) => set({ lastError }),
}));
