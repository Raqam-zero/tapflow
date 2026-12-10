import { requireOptionalNativeModule } from 'expo-modules-core';
import type { EventSubscription } from 'expo-modules-core';
import type {
  InstalledAppInfo,
  NativePermissionStatus,
  NativePlaybackOptions,
  NativeRecordedAction,
  PlaybackCompletedEvent,
  PlaybackErrorEvent,
  PlaybackProgressEvent,
  RecordingConfirmedEvent,
  RecordingStateEvent,
} from './TapFlowAccessibility.types';

interface TapFlowNativeModuleInterface {
  getPermissionStatus(): Promise<NativePermissionStatus>;
  openAccessibilitySettings(): Promise<boolean>;
  openOverlaySettings(): Promise<boolean>;
  getInstalledApps(): Promise<InstalledAppInfo[]>;
  startRecording(minimizeApp: boolean): Promise<boolean>;
  pauseRecording(): Promise<boolean>;
  resumeRecording(): Promise<boolean>;
  confirmRecording(): Promise<NativeRecordedAction[]>;
  cancelRecording(): Promise<boolean>;
  getCapturedActions(): Promise<NativeRecordedAction[]>;
  startPlayback(
    actions: NativeRecordedAction[],
    options: NativePlaybackOptions
  ): Promise<boolean>;
  pausePlayback(): Promise<boolean>;
  resumePlayback(): Promise<boolean>;
  stopPlayback(): Promise<boolean>;
  addListener<K extends keyof TapFlowNativeEvents>(
    eventName: K,
    listener: (event: TapFlowNativeEvents[K]) => void
  ): EventSubscription;
}

export interface TapFlowNativeEvents {
  onActionCaptured: NativeRecordedAction;
  onRecordingStateChanged: RecordingStateEvent;
  onRecordingConfirmed: RecordingConfirmedEvent;
  onPlaybackProgress: PlaybackProgressEvent;
  onPlaybackCompleted: PlaybackCompletedEvent;
  onPlaybackError: PlaybackErrorEvent;
}

const nativeModule =
  requireOptionalNativeModule<TapFlowNativeModuleInterface>('TapFlowAccessibility');

export const isTapFlowNativeAvailable = Boolean(nativeModule);

export const TapFlowAccessibility = {
  isAvailable: () => Boolean(nativeModule),

  async getPermissionStatus(): Promise<NativePermissionStatus> {
    if (!nativeModule) {
      return {
        accessibilityEnabled: false,
        overlayEnabled: false,
        isNativeAvailable: false,
        apiLevel: 0,
      };
    }
    return nativeModule.getPermissionStatus();
  },

  async openAccessibilitySettings(): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.openAccessibilitySettings();
  },

  async openOverlaySettings(): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.openOverlaySettings();
  },

  async getInstalledApps(): Promise<InstalledAppInfo[]> {
    if (!nativeModule) return [];
    return nativeModule.getInstalledApps();
  },

  async startRecording(minimizeApp = true): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.startRecording(minimizeApp);
  },

  async pauseRecording(): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.pauseRecording();
  },

  async resumeRecording(): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.resumeRecording();
  },

  async confirmRecording(): Promise<NativeRecordedAction[]> {
    if (!nativeModule) return [];
    return nativeModule.confirmRecording();
  },

  async cancelRecording(): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.cancelRecording();
  },

  async getCapturedActions(): Promise<NativeRecordedAction[]> {
    if (!nativeModule) return [];
    return nativeModule.getCapturedActions();
  },

  async startPlayback(
    actions: NativeRecordedAction[],
    options: NativePlaybackOptions
  ): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.startPlayback(actions, options);
  },

  async pausePlayback(): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.pausePlayback();
  },

  async resumePlayback(): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.resumePlayback();
  },

  async stopPlayback(): Promise<boolean> {
    if (!nativeModule) return false;
    return nativeModule.stopPlayback();
  },

  addListener<K extends keyof TapFlowNativeEvents>(
    eventName: K,
    listener: (event: TapFlowNativeEvents[K]) => void
  ): EventSubscription | null {
    if (!nativeModule) return null;
    return nativeModule.addListener(eventName, listener);
  },
};
