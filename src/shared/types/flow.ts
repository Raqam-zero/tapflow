import type {
  ActionType,
  NativePermissionStatus,
  OnCompleteAction,
  RecordingMode,
  RepeatMode,
} from '@modules/tapflow-accessibility';

export type {
  ActionType,
  NativePermissionStatus,
  OnCompleteAction,
  RecordingMode,
  RepeatMode,
};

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
  url?: string | null;
}

export interface PlaybackConfig {
  speedMultiplier: number;
  repeatCount: number;
  repeatMode?: RepeatMode;
  repeatDurationMinutes?: number;
  loopDelayMs: number;
  countdownSeconds: number;
  showTouchMarkers: boolean;
  onCompleteAction?: OnCompleteAction;
}

export interface FlowScheduleConfig {
  enabled: boolean;
  mode: 'delay' | 'daily';
  delayMinutes?: number;
  nextRunAt?: number | null;
  dailyHour?: number;
  dailyMinute?: number;
}

export interface FlowTriggerConfig {
  enabled: boolean;
  packageName: string;
  appName: string;
}

export interface AutomationFlow {
  id: string;
  name: string;
  targetAppName: string;
  targetPackageName: string;
  actions: FlowAction[];
  playback: PlaybackConfig;
  schedule?: FlowScheduleConfig;
  trigger?: FlowTriggerConfig;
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
