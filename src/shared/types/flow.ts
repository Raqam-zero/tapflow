import type { ActionType, NativePermissionStatus } from '@modules/tapflow-accessibility';

export type { ActionType, NativePermissionStatus };

export type EngineMode = 'native_android' | 'touch_pad';

export type ThemePreference = 'dark' | 'light' | 'system';

export interface FlowAction {
  id: string;
  type: ActionType;
  timestamp: number;
  delayMs: number;
  durationMs: number;
  x: number;
  y: number;
  endX?: number | null;
  endY?: number | null;
  screenWidth: number;
  screenHeight: number;
  packageName?: string | null;
  appName?: string | null;
  targetLabel?: string | null;
  textValue?: string | null;
  viewId?: string | null;
}

export interface PlaybackConfig {
  speedMultiplier: number;
  repeatCount: number;
  loopDelayMs: number;
  countdownSeconds: number;
  showTouchMarkers: boolean;
}

export interface AutomationFlow {
  id: string;
  name: string;
  targetAppName: string;
  targetPackageName: string;
  actions: FlowAction[];
  playback: PlaybackConfig;
  createdAt: number;
  updatedAt: number;
  lastRunAt: number | null;
  runCount: number;
}

export interface RunHistoryItem {
  id: string;
  flowId: string;
  flowName: string;
  targetAppName: string;
  startedAt: number;
  durationMs: number;
  executedSteps: number;
  completedLoops: number;
  speedMultiplier: number;
  status: 'completed' | 'stopped';
}

export interface ActivePlaybackState {
  status: 'idle' | 'countdown' | 'playing' | 'paused';
  flowId: string | null;
  flowName: string | null;
  countdownRemaining: number;
  currentStepIndex: number;
  totalSteps: number;
  currentLoop: number;
  totalLoops: number;
  activeAction: FlowAction | null;
  mode: EngineMode;
}
