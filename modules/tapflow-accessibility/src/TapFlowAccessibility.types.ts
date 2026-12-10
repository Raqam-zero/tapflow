export type ActionType =
  | 'app_launch'
  | 'tap'
  | 'double_tap'
  | 'long_press'
  | 'swipe'
  | 'text_input'
  | 'back'
  | 'home'
  | 'recents'
  | 'wait';

export interface NativeRecordedAction {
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

export interface NativePermissionStatus {
  accessibilityEnabled: boolean;
  overlayEnabled: boolean;
  isNativeAvailable: boolean;
  apiLevel: number;
}

export interface InstalledAppInfo {
  packageName: string;
  appName: string;
  iconUri?: string | null;
}

export interface NativePlaybackOptions {
  speedMultiplier: number;
  repeatCount: number;
  loopDelayMs: number;
  showTouchMarkers: boolean;
}

export interface RecordingStateEvent {
  state: 'idle' | 'recording' | 'paused';
  actionCount: number;
}

export interface RecordingConfirmedEvent {
  actions: NativeRecordedAction[];
  actionCount: number;
}

export interface PlaybackProgressEvent {
  stepIndex: number;
  totalSteps: number;
  loop: number;
  totalLoops: number;
  actionId: string;
  actionType: ActionType;
}

export interface PlaybackCompletedEvent {
  status: 'completed' | 'stopped';
  completedLoops: number;
  executedSteps: number;
  durationMs: number;
}

export interface PlaybackErrorEvent {
  message: string;
}
