import { useUniwind } from 'uniwind';
import type { ActionType } from '@/shared/types/flow';

export interface DesignTokens {
  canvas: string;
  card: string;
  elevated: string;
  well: string;
  borderSubtle: string;
  borderStrong: string;
  borderHandle: string;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  onAccent: string;
  onDanger: string;
  accent: string;
  accentInk: string;
  accentStroke: string;
  accentTint: string;
  danger: string;
  dangerTint: string;
  success: string;
  warning: string;
  floating: string;
  floatingBorder: string;
  isDark: boolean;
}

export const DARK_TOKENS: DesignTokens = {
  canvas: '#000000',
  card: '#141414',
  elevated: '#1F1F1F',
  well: '#1F1F1F',
  borderSubtle: '#212121',
  borderStrong: '#2E2E2E',
  borderHandle: '#474747',
  ink: '#FFFFFF',
  inkSecondary: '#A1A1A1',
  inkMuted: '#6B6B6B',
  onAccent: '#000000',
  onDanger: '#FFFFFF',
  accent: '#C7FF00',
  accentInk: '#C7FF00',
  accentStroke: '#C7FF00',
  accentTint: 'rgba(199, 255, 0, 0.14)',
  danger: '#FF5555',
  dangerTint: 'rgba(255, 85, 85, 0.15)',
  success: '#85E13A',
  warning: '#F59E0B',
  floating: 'rgba(18, 18, 18, 0.94)',
  floatingBorder: 'rgba(255, 255, 255, 0.08)',
  isDark: true,
};

export const LIGHT_TOKENS: DesignTokens = {
  canvas: '#F5F5F7',
  card: '#FFFFFF',
  elevated: '#FFFFFF',
  well: '#F0F0F3',
  borderSubtle: '#E5E5EA',
  borderStrong: '#D1D1D6',
  borderHandle: '#C7C7CC',
  ink: '#09090B',
  inkSecondary: '#52525B',
  inkMuted: '#71717A',
  onAccent: '#FFFFFF',
  onDanger: '#FFFFFF',
  accent: '#4D7C0F',
  accentInk: '#4D7C0F',
  accentStroke: '#4D7C0F',
  accentTint: 'rgba(77, 124, 15, 0.12)',
  danger: '#DC2626',
  dangerTint: 'rgba(220, 38, 38, 0.12)',
  success: '#16A34A',
  warning: '#D97706',
  floating: 'rgba(255, 255, 255, 0.95)',
  floatingBorder: 'rgba(9, 9, 11, 0.08)',
  isDark: false,
};

export function useDesignTokens(): DesignTokens {
  const { theme } = useUniwind();
  return theme === 'light' ? LIGHT_TOKENS : DARK_TOKENS;
}

export const ACTION_LABELS: Record<ActionType, string> = {
  app_launch: 'Open App',
  tap: 'Tap',
  double_tap: 'Double Tap',
  long_press: 'Long Press',
  swipe: 'Swipe',
  text_input: 'Type Text',
  back: 'Back',
  home: 'Home',
  recents: 'Recents',
  wait: 'Delay',
  open_url: 'Open URL',
  wait_app: 'Wait for App',
  click_element: 'Click Element',
  wait_element: 'Wait for Element',
  show_message: 'Show Toast',
};
