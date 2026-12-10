import type { AutomationFlow, RunHistoryItem } from '@/shared/types/flow';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const now = Date.now();

export const INITIAL_FLOWS: AutomationFlow[] = [
  {
    id: 'flow-sample-1',
    name: 'فتح وتشغيل الموسيقى',
    targetAppName: 'Spotify',
    targetPackageName: 'com.spotify.music',
    createdAt: now - DAY,
    updatedAt: now - DAY,
    lastRunAt: now - 2 * HOUR,
    runCount: 1,
    playback: {
      speedMultiplier: 1,
      repeatCount: 1,
      loopDelayMs: 600,
      countdownSeconds: 2,
      showTouchMarkers: true,
    },
    actions: [
      {
        id: 'step-1',
        type: 'app_launch',
        timestamp: now - DAY,
        delayMs: 250,
        durationMs: 600,
        x: 0.5,
        y: 0.5,
        screenWidth: 1080,
        screenHeight: 2400,
        packageName: 'com.spotify.music',
        appName: 'Spotify',
        targetLabel: 'فتح Spotify',
      },
      {
        id: 'step-2',
        type: 'tap',
        timestamp: now - DAY + 800,
        delayMs: 700,
        durationMs: 85,
        x: 0.3,
        y: 0.34,
        screenWidth: 1080,
        screenHeight: 2400,
        packageName: 'com.spotify.music',
        appName: 'Spotify',
        targetLabel: 'فتح قائمة التشغيل',
      },
      {
        id: 'step-3',
        type: 'tap',
        timestamp: now - DAY + 1500,
        delayMs: 550,
        durationMs: 85,
        x: 0.82,
        y: 0.48,
        screenWidth: 1080,
        screenHeight: 2400,
        packageName: 'com.spotify.music',
        appName: 'Spotify',
        targetLabel: 'الضغط على تشغيل',
      },
    ],
  },
];

export const INITIAL_RUNS: RunHistoryItem[] = [
  {
    id: 'run-sample-1',
    flowId: 'flow-sample-1',
    flowName: 'فتح وتشغيل الموسيقى',
    targetAppName: 'Spotify',
    startedAt: now - 2 * HOUR,
    durationMs: 2400,
    executedSteps: 3,
    completedLoops: 1,
    speedMultiplier: 1,
    status: 'completed',
  },
];
