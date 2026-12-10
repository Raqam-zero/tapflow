import type { AutomationFlow } from '@/types/flow';

export function formatDurationMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const seconds = ms / 1000;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  return `${mins}m ${rem}s`;
}

export function formatRelativeTime(timestamp: number | null): string {
  if (!timestamp) return 'Never run';
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

export function computeFlowDurationMs(flow: AutomationFlow): number {
  const singlePass = flow.actions.reduce(
    (sum, action) => sum + action.delayMs + action.durationMs,
    0
  );
  const speed = flow.playback.speedMultiplier || 1;
  return Math.round(singlePass / speed);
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
