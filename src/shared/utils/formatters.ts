import type { AutomationFlow } from '@/shared/types/flow';

export function formatDurationMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  return `${mins}m ${rem}s`;
}

export function formatRelativeTime(timestamp: number | null): string {
  if (!timestamp) return 'Not run yet';
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export function computeFlowDurationMs(flow: AutomationFlow): number {
  const raw = flow.actions.reduce(
    (sum, step) => sum + step.delayMs + step.durationMs,
    0
  );
  return Math.round(raw / (flow.playback.speedMultiplier || 1));
}

export function formatCoordPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function createActionId(prefix = 'act'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function getNowMs(): number {
  return Date.now();
}
