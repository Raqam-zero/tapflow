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
  | 'wait'
  | 'open_url'
  | 'wait_app'
  | 'click_element'
  | 'wait_element'
  | 'show_message';

export type RecordingMode = 'smart' | 'normal';
export type RepeatMode = 'count' | 'duration' | 'infinite';
export type OnCompleteAction = 'return_app' | 'stay' | 'home';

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
  url?: string | null;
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

export interface NativeRecordingOptions {
  minimizeApp?: boolean;
  targetPackageName?: string | null;
  targetAppName?: string | null;
  smartMode?: boolean;
  recordClicks?: boolean;
  recordScrolls?: boolean;
  recordText?: boolean;
  recordDelays?: boolean;
}

export interface NativePlaybackOptions {
  speedMultiplier: number;
  repeatCount: number;
  repeatMode?: RepeatMode;
  repeatDurationMinutes?: number;
  loopDelayMs: number;
  showTouchMarkers: boolean;
  smartMode?: boolean;
  onCompleteAction?: OnCompleteAction;
}

export interface NativeAppTrigger {
  flowId: string;
  packageName: string;
  actions: NativeRecordedAction[];
  options: NativePlaybackOptions;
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

export interface AppTriggerFiredEvent {
  flowId: string;
  packageName: string;
}
