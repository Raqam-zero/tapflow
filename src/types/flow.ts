import type { ActionType, NativePermissionStatus } from '@modules/tapflow-accessibility';

export type { ActionType, NativePermissionStatus };

export type FlowCategory =
  | 'social'
  | 'productivity'
  | 'gaming'
  | 'system'
  | 'custom';

export type EngineMode = 'native_android' | 'interactive_sandbox';

export type ThemePreference = 'dark' | 'light' | 'system';

export interface FlowAction {
  id: string;
  type: ActionType;
  timestamp: number;
  delayMs: number;
  durationMs: number;
  /** Normalized horizontal screen coordinate (0.0 to 1.0) */
  x: number;
  /** Normalized vertical screen coordinate (0.0 to 1.0) */
  y: number;
  /** Normalized swipe destination X (0.0 to 1.0) */
  endX?: number | null;
  /** Normalized swipe destination Y (0.0 to 1.0) */
  endY?: number | null;
  screenWidth: number;
  screenHeight: number;
  packageName?: string | null;
  appName?: string | null;
  targetLabel?: string | null;
  textValue?: string | null;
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
  category: FlowCategory;
  targetAppName: string;
  targetPackageName: string;
  notes?: string;
  actions: FlowAction[];
  playback: PlaybackConfig;
  createdAt: number;
  updatedAt: number;
  lastRunAt: number | null;
  runCount: number;
  isFavorite: boolean;
  recordedWith: EngineMode;
}

export interface RunHistoryItem {
  id: string;
  flowId: string;
  flowName: string;
  targetAppName: string;
  category: FlowCategory;
  startedAt: number;
  durationMs: number;
  executedSteps: number;
  completedLoops: number;
  speedMultiplier: number;
  status: 'completed' | 'stopped' | 'failed';
  mode: EngineMode;
}

export interface SandboxAppTarget {
  id: string;
  appName: string;
  packageName: string;
  category: FlowCategory;
  accentColor: string;
  shortCode: string;
  tagline: string;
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
