import { create } from 'zustand';
import type {
  ActivePlaybackState,
  EngineMode,
  FlowAction,
  NativePermissionStatus,
} from '@/shared/types/flow';

interface RecorderStoreState {
  isRecorderOpen: boolean;
  permissions: NativePermissionStatus;
  recordingState: 'idle' | 'recording' | 'paused';
  recordingMode: EngineMode;
  draftActions: FlowAction[];
  pendingConfirmActions: FlowAction[] | null;
  playback: ActivePlaybackState;
  lastError: string | null;

  openRecorder: () => void;
  closeRecorder: () => void;
  setPermissions: (status: NativePermissionStatus) => void;
  setRecordingState: (state: 'idle' | 'recording' | 'paused', mode?: EngineMode) => void;
  appendDraftAction: (action: FlowAction) => void;
  removeDraftAction: (actionId: string) => void;
  reorderDraftActions: (actions: FlowAction[]) => void;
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
  mode: 'touch_pad',
};

export const useRecorderStore = create<RecorderStoreState>((set) => ({
  isRecorderOpen: false,
  permissions: {
    accessibilityEnabled: false,
    overlayEnabled: false,
    isNativeAvailable: false,
    apiLevel: 0,
  },
  recordingState: 'idle',
  recordingMode: 'touch_pad',
  draftActions: [],
  pendingConfirmActions: null,
  playback: INITIAL_PLAYBACK,
  lastError: null,

  openRecorder: () => set({ isRecorderOpen: true }),
  closeRecorder: () => set({ isRecorderOpen: false }),
  setPermissions: (permissions) => set({ permissions }),
  setRecordingState: (recordingState, mode) =>
    set((state) => ({
      recordingState,
      recordingMode: mode ?? state.recordingMode,
    })),
  appendDraftAction: (action) =>
    set((state) => ({ draftActions: [...state.draftActions, action] })),
  removeDraftAction: (actionId) =>
    set((state) => ({
      draftActions: state.draftActions.filter((a) => a.id !== actionId),
    })),
  reorderDraftActions: (draftActions) => set({ draftActions }),
  clearDraftActions: () =>
    set({ draftActions: [], recordingState: 'idle' }),
  setPendingConfirmActions: (pendingConfirmActions) =>
    set({ pendingConfirmActions }),
  updatePlayback: (patch) =>
    set((state) => ({ playback: { ...state.playback, ...patch } })),
  resetPlayback: () => set({ playback: INITIAL_PLAYBACK }),
  setLastError: (lastError) => set({ lastError }),
}));
